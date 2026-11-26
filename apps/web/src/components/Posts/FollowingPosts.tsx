'use client';

import { AsyncStatus, HomeTab, ScrollListKey, type SocialDiscoverSource, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { createIndicator, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import type { InfiniteData } from '@tanstack/react-query';
import { uniqBy } from 'lodash-es';
import { memo } from 'react';

import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { FollowingEmptyGuide } from '#/components/FollowingEmptyGuide/FollowingEmptyGuide.js';
import { ListInPage } from '#/components/ListInPage.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { HOME_TIMELINE_HEADER_OFFSET_CLASS } from '#/components/Posts/homeTimelineHeaderOffset.js';
import { getPostItemContent } from '#/components/VirtualList/getPostItemContent.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { followingQueryKeys, resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { getPostDedupeKey } from '#/helpers/getPostDedupeKey.js';
import { getProfileState } from '#/helpers/getProfileState.js';
import { developerListFixturesEnabled } from '#/helpers/isProductionDeployment.js';
import { mergeThreadPostsWithoutSource } from '#/helpers/mergeThreadPosts.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { useListFixture } from '#/hooks/useForcedListQueryResult.js';
import { useHomePostSourceParams } from '#/hooks/useHomeFeedParams.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { usePostNewItems } from '#/hooks/usePostNewItems.js';
import { useSocialDiscoverSourcesWithWhitelist } from '#/hooks/useSocialDiscoverSourcesWithWhitelist.js';
import type { Session } from '#/providers/types/Session.js';
import type { Post, Profile } from '#/providers/types/SocialMedia.js';
import type { ListFixture } from '#/store/useListFixtureStore.js';
import { useBskyProfileStore } from '#/store/useProfileStore/useBskyProfileStore.js';
import { useFarcasterProfileStore } from '#/store/useProfileStore/useFarcasterProfileStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';
import { useTwitterProfileStore } from '#/store/useProfileStore/useTwitterProfileStore.js';

interface FollowingPostsTimelineProps {
    profiles: Record<SocialDiscoverSource, Profile | null>;
    scope: string;
    sessions: Record<SocialDiscoverSource, Session | null>;
    sources: SocialDiscoverSource[];
}

function selectFollowingPosts(data: InfiniteData<Pageable<Post, PageIndicator>>) {
    const posts = data.pages.flatMap((page) =>
        page.data.concat().sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0)),
    );
    return mergeThreadPostsWithoutSource(uniqBy(posts, getPostDedupeKey));
}

function sourceRequiresFirefly(source: SocialDiscoverSource) {
    return source === Source.Farcaster || source === Source.Twitter;
}

function FollowingPostsEmptyMessage() {
    return <Trans>Follow more friends to continue exploring on {resolveSourceName(Source.Posts)}.</Trans>;
}

function FollowingPostsFixtureView({ listFixture }: { listFixture: Exclude<ListFixture, 'live'> }) {
    if (listFixture === 'error') return <LoadErrorFallback />;
    return <NoResultsFallback message={<FollowingPostsEmptyMessage />} />;
}

/** Mounts only when developer fixtures are on, so production never subscribes to that store. */
function FollowingSignedInEmpty() {
    const listFixture = useListFixture();
    if (listFixture === 'live') return <FollowingEmptyGuide />;
    return <FollowingPostsFixtureView listFixture={listFixture} />;
}

const FollowingPostsTimeline = memo(function FollowingPostsTimeline({
    profiles,
    scope,
    sessions,
    sources,
}: FollowingPostsTimelineProps) {
    const queryKey = followingQueryKeys.posts(scope, sources);
    const queryResult = useMultiInfiniteQueryPageable(
        queryKey,
        sources.map((source) => ({
            key: source,
            // Lens has been flaky/slow lately; drop it after 3s when another source can
            // fill the feed. Solo, the only alternatives are a crash or a fake-empty
            // feed, so give it the full budget instead.
            timeout: source === Source.Lens && sources.length > 1 ? 3 * 1000 : HOME_PERSONALIZED_FEED_TIMEOUT_MS,
            async queryFn({ pageParam, signal }) {
                const indicator = createIndicator(undefined, pageParam);
                const profile = profiles[source];
                const session = sessions[source];
                if (!profile?.profileId || !session) throw new DOMException('The account changed.', 'AbortError');

                const current = getProfileState(source);
                if (
                    current.currentProfile?.profileId !== profile.profileId ||
                    current.currentProfileSession?.profileId !== session.profileId
                ) {
                    throw new DOMException('The account changed.', 'AbortError');
                }

                const provider = resolveSocialMediaProvider(source);
                return provider.discoverPostsById(profile.profileId, pageParam ? indicator : undefined, signal);
            },
        })),
        selectFollowingPosts,
        {
            gcTime: 10 * 60 * 1000,
            staleTime: 5 * 60 * 1000,
            throwOnAllFailed: true,
        },
    );

    const newItems = usePostNewItems({ queryKey, select: selectFollowingPosts, current: queryResult.data });

    return (
        <ListInPage
            source={Source.Posts}
            key={Source.Posts}
            queryResult={queryResult}
            newItems={newItems}
            newItemsOffsetClassName={HOME_TIMELINE_HEADER_OFFSET_CLASS}
            VirtualListProps={{
                listKey: `${ScrollListKey.Following}:${Source.Posts}:${scope}`,
                computeItemKey: (index, post) => `${post.postId}-${index}`,
                itemContent: (index, post) =>
                    getPostItemContent(index, post, `${ScrollListKey.Following}:${Source.Posts}:${scope}`),
            }}
            NoResultsFallbackProps={{
                message: <FollowingPostsEmptyMessage />,
            }}
        />
    );
});

/**
 * Rewriting this timeline's query result still leaves its rows on screen.
 * Unmount the timeline while a developer fixture is on.
 */
function FollowingPostsTimelineGate(props: FollowingPostsTimelineProps) {
    const listFixture = useListFixture();
    if (listFixture !== 'live') return <FollowingPostsFixtureView listFixture={listFixture} />;
    return <FollowingPostsTimeline {...props} />;
}

export const FollowingPosts = memo(function FollowingPosts() {
    const profiles = useCurrentProfilesAll();
    const availableSources = useSocialDiscoverSourcesWithWhitelist(HomeTab.Following);
    const { sources: requestedSources } = useHomePostSourceParams(HomeTab.Following, availableSources);

    const farcasterHydrated = usePersistHydrated(useFarcasterProfileStore);
    const lensHydrated = usePersistHydrated(useLensProfileStore);
    const bskyHydrated = usePersistHydrated(useBskyProfileStore);
    const twitterHydrated = usePersistHydrated(useTwitterProfileStore);
    const fireflyHydrated = usePersistHydrated(useFireflyProfileStore);

    const statuses: Record<SocialDiscoverSource, AsyncStatus> = {
        [Source.Farcaster]: useFarcasterProfileStore.use.status(),
        [Source.Lens]: useLensProfileStore.use.status(),
        [Source.Bsky]: useBskyProfileStore.use.status(),
        [Source.Twitter]: useTwitterProfileStore.use.status(),
    };
    const fireflyStatus = useFireflyProfileStore.use.status();

    const sessions: Record<SocialDiscoverSource, Session | null> = {
        [Source.Farcaster]: useFarcasterProfileStore.use.currentProfileSession(),
        [Source.Lens]: useLensProfileStore.use.currentProfileSession(),
        [Source.Bsky]: useBskyProfileStore.use.currentProfileSession(),
        [Source.Twitter]: useTwitterProfileStore.use.currentProfileSession(),
    };
    const hydration: Record<SocialDiscoverSource, boolean> = {
        [Source.Farcaster]: farcasterHydrated,
        [Source.Lens]: lensHydrated,
        [Source.Bsky]: bskyHydrated,
        [Source.Twitter]: twitterHydrated,
    };
    const fireflySession = useFireflyProfileStore.use.currentProfileSession();
    const sources = requestedSources.filter((source) => availableSources.includes(source));
    const needsFirefly = sources.includes(Source.Farcaster) || sources.includes(Source.Twitter);

    if (
        sources.some((source) => !hydration[source] || statuses[source] !== AsyncStatus.Idle) ||
        (needsFirefly && (!fireflyHydrated || fireflyStatus !== AsyncStatus.Idle))
    ) {
        return <FeedLoadingIndicator />;
    }

    const activeSources = sources.filter((source) => {
        if (!profiles[source]?.profileId || !sessions[source]) return false;
        return !sourceRequiresFirefly(source) || !!fireflySession;
    });

    if (!activeSources.length) {
        // Signed-in but nothing feeds this timeline (email-only signup, or X while gated):
        // guide to bind or pick follows; the sign-in prompt is for the genuinely signed-out.
        const signedIn = !!fireflySession || Object.values(sessions).some(Boolean);
        if (!signedIn) return <NotLoginFallback source={Source.Posts} />;
        if (!developerListFixturesEnabled) return <FollowingEmptyGuide />;
        return <FollowingSignedInEmpty />;
    }

    const identity = [
        ...activeSources.map((source) => `${source}:${sessions[source]!.profileId}`),
        ...(activeSources.some(sourceRequiresFirefly) ? [`firefly:${fireflySession!.profileId}`] : []),
    ].join('|');
    const scope = resolveFollowingQueryScope(identity);

    if (!developerListFixturesEnabled) {
        return <FollowingPostsTimeline profiles={profiles} scope={scope} sessions={sessions} sources={activeSources} />;
    }
    return <FollowingPostsTimelineGate profiles={profiles} scope={scope} sessions={sessions} sources={activeSources} />;
});
