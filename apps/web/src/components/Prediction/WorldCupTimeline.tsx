'use client';

import MessagesIcon from '@dimensiondev/assets/messages.svg';
import { AsyncStatus, ScrollListKey, Source } from '@dimensiondev/enums';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { memo, useCallback, useMemo } from 'react';

import type { WorldCupFeedInitialData } from '#/app/[locale]/(normal)/(home)/(discover)/world-cup-feed/getWorldCupFeedPageData.js';
import { ListInPage } from '#/components/ListInPage.js';
import { OrbTimelineCell } from '#/components/Posts/OrbTimelineCell.js';
import { StaticListInPage } from '#/components/StaticListInPage.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { SSR_LIST_LIMIT } from '#/constants/ssr.js';
import { resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { withDeadline } from '#/helpers/withDeadline.js';
import { useHomeFeedInitialData } from '#/hooks/useHomeFeedInitialData.js';
import { usePersonalizedFeedReconciliation } from '#/hooks/usePersonalizedFeedReconciliation.js';
import { getLensWorldCupPosts } from '#/providers/lens/getLensWorldCupPosts.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';
import type { HomeFeedSeed } from '#/types/HomeFeedSeed.js';

interface WorldCupTimelineProps {
    initialFeedSeed?: HomeFeedSeed<WorldCupFeedInitialData>;
}

export function WorldCupTimelineFallback({ initialFeedSeed }: WorldCupTimelineProps) {
    const posts = initialFeedSeed?.data.pages.flatMap((page) => page.data).slice(0, SSR_LIST_LIMIT) ?? [];
    const listKey = `${ScrollListKey.Discover}:world-cup`;

    return (
        <StaticListInPage
            source={Source.Lens}
            data={posts}
            VirtualListProps={{
                listKey,
                initialItemCount: posts.length,
                computeItemKey: (index, post) => `${post.postId}-${index}`,
                // eslint-disable-next-line react/no-unstable-nested-components -- render prop, not a component
                itemContent: (index, post) => (
                    <OrbTimelineCell key={post.postId} post={post} listKey={listKey} index={index} disableAnimate />
                ),
            }}
            NoResultsFallbackProps={{
                icon: <MessagesIcon width={24} height={24} />,
                message: <Trans>No comments yet. Be the first to post!</Trans>,
            }}
        />
    );
}

export const WorldCupTimeline = memo(function WorldCupTimeline({ initialFeedSeed }: WorldCupTimelineProps) {
    const listKey = `${ScrollListKey.Discover}:world-cup`;
    const mounted = useMounted();
    const lensStatus = useLensProfileStore.use.status();
    const currentProfileSession = useLensProfileStore.use.currentProfileSession();
    const lensAccountId = mounted && lensStatus === AsyncStatus.Idle ? currentProfileSession?.profileId : undefined;
    const accountScope = lensAccountId ? resolveFollowingQueryScope(lensAccountId) : undefined;
    const queryScope = accountScope ?? 'anonymous';
    const anonymousQueryKey = useMemo(() => ['posts', Source.Lens, 'orb-timeline', 'anonymous'], []);
    const queryKey = useMemo(() => ['posts', Source.Lens, 'orb-timeline', queryScope], [queryScope]);
    const refreshQueryKey = useMemo(() => ['posts', Source.Lens, 'orb-timeline-viewer', accountScope], [accountScope]);
    const initialData = useHomeFeedInitialData({
        anonymousQueryKey,
        initialData: initialFeedSeed?.data,
        isAnonymous: !accountScope,
    });
    const fetchPersonalizedFirstPage = useCallback(async (signal: AbortSignal) => {
        const result = await withDeadline(
            () =>
                getLensWorldCupPosts(createIndicator(undefined, '', SSR_LIST_LIMIT), {
                    withSession: true,
                }),
            HOME_PERSONALIZED_FEED_TIMEOUT_MS,
            signal,
        );
        if (!result.done) throw new Error('The World Cup feed request timed out.');
        return result.value;
    }, []);
    const viewerRefresh = usePersonalizedFeedReconciliation({
        enabled: !!accountScope,
        feedQueryKey: queryKey,
        fetchFirstPage: fetchPersonalizedFirstPage,
        reconciliationKey: accountScope ?? 'anonymous',
        refreshQueryKey,
    });
    const queryResult = useSuspenseInfiniteQuery({
        queryKey,
        async queryFn({ pageParam, signal }) {
            const result = await withDeadline(
                () =>
                    getLensWorldCupPosts(createIndicator(undefined, pageParam, SSR_LIST_LIMIT), {
                        withSession: viewerRefresh.isPersonalized,
                    }),
                HOME_PERSONALIZED_FEED_TIMEOUT_MS,
                signal,
            );
            if (!result.done) throw new Error('The World Cup feed request timed out.');
            return result.value;
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        select: (data) => data.pages.flatMap((x) => x.data),
        ...initialData,
        meta:
            initialFeedSeed || lensAccountId
                ? { rscSeededByProp: !!initialFeedSeed, viewerScoped: !!lensAccountId }
                : undefined,
        staleTime: lensAccountId ? Infinity : initialFeedSeed?.status === 'partial' ? 10_000 : 60_000,
    });
    const visibleQueryResult = viewerRefresh.isRefreshing ? { ...queryResult, hasNextPage: false } : queryResult;

    return (
        <ListInPage
            source={Source.Lens}
            queryResult={visibleQueryResult}
            VirtualListProps={{
                listKey,
                initialItemCount: Math.min(queryResult.data.length, SSR_LIST_LIMIT),
                computeItemKey: (index, post) => `${post.postId}-${index}`,
                // eslint-disable-next-line react/no-unstable-nested-components -- render prop, not a component
                itemContent: (index, post) => (
                    <OrbTimelineCell
                        key={post.postId}
                        post={post}
                        listKey={listKey}
                        index={index}
                        disableAnimate={!!initialFeedSeed && index < SSR_LIST_LIMIT}
                    />
                ),
            }}
            NoResultsFallbackProps={{
                icon: <MessagesIcon width={24} height={24} />,
                message: <Trans>No comments yet. Be the first to post!</Trans>,
            }}
        />
    );
});
