'use client';

import { AsyncStatus, PostType, type SocialDiscoverSource, Source } from '@dimensiondev/enums';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import { createIndicator, createNextIndicator, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { type QueryKey, useQueryClient } from '@tanstack/react-query';
import { uniqBy } from 'lodash-es';
import { useEffect, useMemo, useState } from 'react';

import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import type { DiscoverFeedInitialData } from '#/helpers/buildDiscoverFeedInitialData.js';
import { resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { withDeadline } from '#/helpers/withDeadline.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import { useBskyProfileStore } from '#/store/useProfileStore/useBskyProfileStore.js';
import { useFarcasterProfileStore } from '#/store/useProfileStore/useFarcasterProfileStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';

interface DiscoverPostViewerState {
    fireflyProfileId?: string;
    identityKey: string;
    profileIds: Partial<Record<SocialDiscoverSource, string>>;
    refreshSources: SocialDiscoverSource[];
}

interface RefreshDiscoverPostSourcesOptions {
    feedQueryKey: QueryKey;
    sources: SocialDiscoverSource[];
    viewerState: DiscoverPostViewerState;
}

interface DiscoverPostViewerRefreshState {
    isRefreshing: boolean;
    refreshedSources: SocialDiscoverSource[];
}

const FIRST_PAGE_INDICATOR = createIndicator(undefined, '', 10);

function replaceSourceFirstPage(
    previous: DiscoverFeedInitialData | undefined,
    source: SocialDiscoverSource,
    sourcePage: Pageable<Post, PageIndicator>,
) {
    const firstPage = previous?.pages[0];
    if (!previous || !firstPage) return previous;

    const nextIndicators = JSON.parse(firstPage.nextIndicator?.id ?? '{}') as Record<string, PageIndicator>;
    if (sourcePage.nextIndicator) nextIndicators[source] = sourcePage.nextIndicator;
    else delete nextIndicators[source];

    const posts = firstPage.data
        .filter((post) => post.source !== source)
        .concat(sourcePage.data)
        .sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));
    return {
        pageParams: previous.pageParams.slice(0, 1),
        pages: [
            {
                ...firstPage,
                data: uniqBy(posts, (post) => {
                    if (post.mirrors?.length || post.type === PostType.Mirror) return `${post.postId}:mirror`;
                    return post.postId;
                }),
                nextIndicator: Object.keys(nextIndicators).length
                    ? createNextIndicator(firstPage.indicator, JSON.stringify(nextIndicators))
                    : undefined,
            },
        ],
    };
}

export function useDiscoverPostViewerState(sources: SocialDiscoverSource[]): DiscoverPostViewerState {
    const mounted = useMounted();
    const profiles = useCurrentProfilesAll();
    const farcasterHydrated = usePersistHydrated(useFarcasterProfileStore);
    const fireflyHydrated = usePersistHydrated(useFireflyProfileStore);
    const lensHydrated = usePersistHydrated(useLensProfileStore);
    const bskyHydrated = usePersistHydrated(useBskyProfileStore);
    const farcasterStatus = useFarcasterProfileStore.use.status();
    const fireflyStatus = useFireflyProfileStore.use.status();
    const fireflySession = useFireflyProfileStore.use.currentProfileSession();
    const lensStatus = useLensProfileStore.use.status();
    const bskyStatus = useBskyProfileStore.use.status();
    const globalStatus = useGlobalState.use.asyncStatus();

    return useMemo(() => {
        if (!mounted) {
            return {
                identityKey: sources.map((source) => `${source}:anonymous`).join('|'),
                profileIds: {},
                refreshSources: [],
            };
        }

        const statuses: Partial<Record<SocialDiscoverSource, AsyncStatus>> = {
            [Source.Farcaster]: farcasterStatus,
            [Source.Lens]: lensStatus,
            [Source.Bsky]: bskyStatus,
        };
        const hydration: Partial<Record<SocialDiscoverSource, boolean>> = {
            [Source.Farcaster]: farcasterHydrated,
            [Source.Lens]: lensHydrated,
            [Source.Bsky]: bskyHydrated,
        };
        const profileIds = Object.fromEntries(
            sources.flatMap((source) => {
                const profileId = profiles[source]?.profileId;
                return profileId ? [[source, profileId]] : [];
            }),
        ) as Partial<Record<SocialDiscoverSource, string>>;
        const fireflyProfileId =
            fireflyStatus === AsyncStatus.Idle && fireflySession ? String(fireflySession.profileId) : undefined;
        const accessReady = fireflyHydrated && fireflyStatus === AsyncStatus.Idle && !!fireflyProfileId;
        const refreshSources = sources.filter((source) => {
            if (!accessReady) return false;
            const isSourceReady =
                !!profileIds[source] &&
                hydration[source] === true &&
                statuses[source] === AsyncStatus.Idle &&
                globalStatus[source] === AsyncStatus.Idle;
            if (!isSourceReady) return false;
            return source !== Source.Farcaster || !!fireflyProfileId;
        });

        return {
            fireflyProfileId,
            identityKey: sources
                .map((source) => {
                    const profileId = profileIds[source];
                    if (!profileId || !refreshSources.includes(source)) return `${source}:anonymous`;

                    const sourceScope = resolveFollowingQueryScope(profileId);
                    if (source !== Source.Farcaster) return `${source}:${sourceScope}`;
                    return `${source}:${sourceScope}:${resolveFollowingQueryScope(fireflyProfileId!)}`;
                })
                .join('|'),
            profileIds,
            refreshSources,
        };
    }, [
        bskyStatus,
        bskyHydrated,
        farcasterHydrated,
        farcasterStatus,
        fireflyHydrated,
        fireflySession,
        fireflyStatus,
        globalStatus,
        lensStatus,
        lensHydrated,
        mounted,
        profiles,
        sources,
    ]);
}

export function useRefreshDiscoverPostSources({
    feedQueryKey,
    sources,
    viewerState,
}: RefreshDiscoverPostSourcesOptions) {
    const queryClient = useQueryClient();
    const sourcesKey = sources.join('|');
    const refreshSourcesKey = viewerState.refreshSources.join('|');
    const refreshTargetsKey = JSON.stringify(
        viewerState.refreshSources.flatMap((source) => {
            const profileId = viewerState.profileIds[source];
            if (!profileId) return [];
            return [
                {
                    fireflyProfileId: source === Source.Farcaster ? viewerState.fireflyProfileId : undefined,
                    profileId,
                    source,
                },
            ];
        }),
    );
    const refreshGenerationKey = `${viewerState.identityKey}|${sourcesKey}|${refreshSourcesKey}|${refreshTargetsKey}`;
    const [settledRefresh, setSettledRefresh] = useState<{
        generation: string;
        sources: SocialDiscoverSource[];
    }>();
    const settledCurrentRefresh = settledRefresh?.generation === refreshGenerationKey;
    const isRefreshingViewerSources = viewerState.refreshSources.length > 0 && !settledCurrentRefresh;

    useEffect(() => {
        let active = true;
        const refreshTargets = JSON.parse(refreshTargetsKey) as Array<{
            fireflyProfileId?: string;
            profileId: string;
            source: SocialDiscoverSource;
        }>;
        const refreshes = refreshTargets.map(({ fireflyProfileId, profileId, source }) => {
            const refreshQueryKey = [
                'posts',
                Source.Posts,
                'discover-viewer',
                sourcesKey,
                source,
                resolveFollowingQueryScope(profileId),
                ...(source === Source.Farcaster && fireflyProfileId
                    ? [resolveFollowingQueryScope(fireflyProfileId)]
                    : []),
            ];

            const promise = queryClient
                .fetchQuery({
                    queryKey: refreshQueryKey,
                    meta: { viewerScoped: true },
                    retry: false,
                    async queryFn({ signal }) {
                        const result = await withDeadline(
                            (deadlineSignal) =>
                                resolveSocialMediaProvider(source).discoverPosts(FIRST_PAGE_INDICATOR, deadlineSignal, {
                                    withSession: true,
                                }),
                            HOME_PERSONALIZED_FEED_TIMEOUT_MS,
                            signal,
                        );
                        if (!result.done) throw new DOMException('The provider request timed out.', 'TimeoutError');
                        return result.value;
                    },
                })
                .then((sourcePage) => {
                    queryClient.setQueryData<DiscoverFeedInitialData>(feedQueryKey, (previous) =>
                        replaceSourceFirstPage(previous, source, sourcePage),
                    );
                    return source;
                })
                .catch(() => undefined);

            return { promise, queryKey: refreshQueryKey };
        });

        void Promise.all(refreshes.map(({ promise }) => promise)).then((results) => {
            if (!active) return;
            setSettledRefresh({
                generation: refreshGenerationKey,
                sources: results.filter((source): source is SocialDiscoverSource => source !== undefined),
            });
        });

        return () => {
            active = false;

            for (const { queryKey } of refreshes) {
                void queryClient.cancelQueries({ exact: true, queryKey });
            }
        };
    }, [feedQueryKey, queryClient, refreshGenerationKey, refreshSourcesKey, refreshTargetsKey, sourcesKey]);

    return {
        isRefreshing: isRefreshingViewerSources,
        refreshedSources: settledCurrentRefresh ? settledRefresh.sources : [],
    } satisfies DiscoverPostViewerRefreshState;
}
