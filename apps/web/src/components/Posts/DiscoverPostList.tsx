'use client';

import { ScrollListKey, type SocialDiscoverSource, type SocialSource, type Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import {
    createIndicator,
    INITIAL_PAGEABLE_PARAM,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import type { InfiniteData } from '@tanstack/react-query';
import { uniqBy } from 'lodash-es';
import { useMemo } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { HOME_TIMELINE_HEADER_OFFSET_CLASS } from '#/components/Posts/homeTimelineHeaderOffset.js';
import { StaticListInPage } from '#/components/StaticListInPage.js';
import { getPostItemContent } from '#/components/VirtualList/getPostItemContent.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { SSR_LIST_LIMIT } from '#/constants/ssr.js';
import type { DiscoverFeedInitialData } from '#/helpers/buildDiscoverFeedInitialData.js';
import { getPostDedupeKey } from '#/helpers/getPostDedupeKey.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useHomeFeedInitialData } from '#/hooks/useHomeFeedInitialData.js';
import { usePostNewItems } from '#/hooks/usePostNewItems.js';
import { useDiscoverPostViewerState, useRefreshDiscoverPostSources } from '#/hooks/useRefreshDiscoverPostSources.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { HomeFeedSeed } from '#/types/HomeFeedSeed.js';

interface DiscoverPostListProps {
    source: SocialSource | Source.Posts;
    initialFeedSeed: HomeFeedSeed<DiscoverFeedInitialData | undefined>;
    sources: SocialDiscoverSource[];
}

function selectDiscoverPosts(data: InfiniteData<Pageable<Post, PageIndicator>>) {
    const posts = data.pages.flatMap((page) =>
        page.data.concat().sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0)),
    );
    return uniqBy(posts, getPostDedupeKey);
}

export function DiscoverPostListFallback({ source, initialFeedSeed, sources }: DiscoverPostListProps) {
    const posts = initialFeedSeed.data?.pages.flatMap((page) => page.data).slice(0, SSR_LIST_LIMIT) ?? [];
    const sourcesKey = sources.join(':');
    const listKey = `${ScrollListKey.Discover}:${source}:${sourcesKey}`;

    return (
        <StaticListInPage<Post>
            source={source}
            data={posts}
            VirtualListProps={{
                listKey,
                initialItemCount: posts.length,
                computeItemKey: (index, post) => `${post.postId}-${index}`,
                itemContent: (index, post) =>
                    getPostItemContent(index, post, listKey, {
                        disableAnimate: true,
                    }),
            }}
        />
    );
}

// Not `memo()`: a server component renders this, and a memo client component there is remounted
// each time the page's RSC payload arrives again, losing the list the user returns to.
export function DiscoverPostList({ source, initialFeedSeed, sources }: DiscoverPostListProps) {
    const viewerState = useDiscoverPostViewerState(sources);
    const sourcesKey = sources.join(':');
    const anonymousIdentityKey = useMemo(() => sources.map((source) => `${source}:anonymous`).join('|'), [sources]);
    const anonymousQueryKey = useMemo(
        () => ['posts', source, 'discover', sourcesKey, anonymousIdentityKey],
        [anonymousIdentityKey, source, sourcesKey],
    );
    const queryKey = useMemo(
        () => ['posts', source, 'discover', sourcesKey, viewerState.identityKey],
        [source, sourcesKey, viewerState.identityKey],
    );
    const initialData = useHomeFeedInitialData({
        anonymousQueryKey,
        initialData: initialFeedSeed.data,
        isAnonymous: viewerState.refreshSources.length === 0,
    });
    const viewerRefresh = useRefreshDiscoverPostSources({
        feedQueryKey: queryKey,
        sources,
        viewerState,
    });
    const queryResult = useMultiInfiniteQueryPageable(
        queryKey,
        sources.map((source) => ({
            key: source,
            initialPageParam: createIndicator(undefined, INITIAL_PAGEABLE_PARAM, 10),
            timeout: HOME_PERSONALIZED_FEED_TIMEOUT_MS,
            async queryFn({ pageParam, indicator, signal }) {
                return resolveSocialMediaProvider(source).discoverPosts(
                    indicator ?? (pageParam ? createIndicator(undefined, pageParam) : undefined),
                    signal,
                    { withSession: viewerRefresh.refreshedSources.includes(source) },
                );
            },
        })),
        selectDiscoverPosts,
        {
            gcTime: 10 * 60 * 1000,
            ...initialData,
            meta: { rscSeededByProp: true, viewerScoped: viewerState.refreshSources.length > 0 },
            staleTime:
                viewerState.refreshSources.length > 0
                    ? Infinity
                    : initialFeedSeed.status === 'partial'
                      ? 10_000
                      : 60_000,
            throwOnAllFailed: true,
        },
    );

    const visibleQueryResult = viewerRefresh.isRefreshing ? { ...queryResult, hasNextPage: false } : queryResult;

    const newItems = usePostNewItems({
        queryKey,
        select: selectDiscoverPosts,
        current: queryResult.data,
        enabled: !viewerRefresh.isRefreshing,
    });

    const listKey = `${ScrollListKey.Discover}:${source}:${sourcesKey}`;

    return (
        <ListInPage<Post>
            source={source}
            key={listKey}
            queryResult={visibleQueryResult}
            NoResultsFallbackProps={{ message: <Trans>No posts yet</Trans> }}
            newItems={newItems}
            newItemsOffsetClassName={HOME_TIMELINE_HEADER_OFFSET_CLASS}
            VirtualListProps={{
                listKey,
                initialItemCount: Math.min(queryResult.data.length, SSR_LIST_LIMIT),
                computeItemKey: (index, post) => `${post.postId}-${index}`,
                itemContent: (index, post) =>
                    getPostItemContent(index, post, listKey, {
                        disableAnimate: !!initialFeedSeed.data && index < SSR_LIST_LIMIT,
                    }),
            }}
        />
    );
}
