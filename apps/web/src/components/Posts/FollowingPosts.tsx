'use client';

import { AsyncStatus, HomeTab, PostType, ScrollListKey, type SocialDiscoverSource, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { uniqBy } from 'lodash-es';
import { memo } from 'react';

import { FollowingFeedSkeleton } from '#/components/FollowingFeedSkeleton.js';
import { ListInPage } from '#/components/ListInPage.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { getPostItemContent } from '#/components/VirtualList/getPostItemContent.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { followingQueryKeys, resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { getProfileState } from '#/helpers/getProfileState.js';
import { mergeThreadPostsWithoutSource } from '#/helpers/mergeThreadPosts.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { useHomePostSourceParams } from '#/hooks/useHomeFeedParams.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useSocialDiscoverSourcesWithWhitelist } from '#/hooks/useSocialDiscoverSourcesWithWhitelist.js';
import type { Session } from '#/providers/types/Session.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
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

function sourceRequiresFirefly(source: SocialDiscoverSource) {
    return source === Source.Farcaster || source === Source.Twitter;
}

const FollowingPostsTimeline = memo(function FollowingPostsTimeline({
    profiles,
    scope,
    sessions,
    sources,
}: FollowingPostsTimelineProps) {
    const queryResult = useMultiInfiniteQueryPageable(
        followingQueryKeys.posts(scope, sources),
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
        (data) => {
            const posts = data.pages.flatMap((page) =>
                page.data.concat().sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0)),
            );
            const uniqPosts = uniqBy(posts, (post) => {
                if (post.mirrors?.length || post.type === PostType.Mirror) return `${post.postId}:mirror`;
                return post.postId;
            });
            return mergeThreadPostsWithoutSource(uniqPosts);
        },
        {
            gcTime: 10 * 60 * 1000,
            staleTime: 5 * 60 * 1000,
            throwOnAllFailed: true,
        },
    );

    return (
        <ListInPage
            source={Source.Posts}
            key={Source.Posts}
            queryResult={queryResult}
            VirtualListProps={{
                listKey: `${ScrollListKey.Following}:${Source.Posts}:${scope}`,
                computeItemKey: (index, post) => `${post.postId}-${index}`,
                itemContent: (index, post) =>
                    getPostItemContent(index, post, `${ScrollListKey.Following}:${Source.Posts}:${scope}`),
            }}
            NoResultsFallbackProps={{
                className: 'md:pt-[228px] max-md:py-20',
                message: (
                    <div className="mt-10">
                        <Trans>Follow more friends to continue exploring on {resolveSourceName(Source.Posts)}.</Trans>
                    </div>
                ),
            }}
        />
    );
});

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
        return <FollowingFeedSkeleton />;
    }

    const activeSources = sources.filter((source) => {
        if (!profiles[source]?.profileId || !sessions[source]) return false;
        return !sourceRequiresFirefly(source) || !!fireflySession;
    });

    if (!activeSources.length) {
        // A signed-in visitor with no source that feeds this timeline (e.g. an
        // X-only account while X stays whitelist-gated in Following) must not be
        // told to "Sign in to Firefly" — they already are. Show an empty state
        // and keep the sign-in prompt for the genuinely signed-out case.
        const signedIn = !!fireflySession || Object.values(sessions).some(Boolean);
        if (!signedIn) return <NotLoginFallback source={Source.Posts} />;
        return (
            <NoResultsFallback
                className="mt-20"
                message={
                    <p className="mt-10">
                        <Trans>There is no data available for display.</Trans>
                    </p>
                }
            />
        );
    }

    const identity = [
        ...activeSources.map((source) => `${source}:${sessions[source]!.profileId}`),
        ...(activeSources.some(sourceRequiresFirefly) ? [`firefly:${fireflySession!.profileId}`] : []),
    ].join('|');
    const scope = resolveFollowingQueryScope(identity);

    return <FollowingPostsTimeline profiles={profiles} scope={scope} sessions={sessions} sources={activeSources} />;
});
