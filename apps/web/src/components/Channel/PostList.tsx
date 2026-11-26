'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import type { SocialSource } from '@dimensiondev/enums';
import { ScrollListKey, Source } from '@dimensiondev/enums';
import { createIndicator, createPageable, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { type InfiniteData, useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { useCallback } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { LegacyCommentTimelineCell } from '#/components/Posts/LegacyCommentTimelineCell.js';
import { getPostItemContent } from '#/components/VirtualList/getPostItemContent.js';
import { isLpt1Post } from '#/helpers/lpt1.js';
import { mergeThreadPosts } from '#/helpers/mergeThreadPosts.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { usePostNewItems } from '#/hooks/usePostNewItems.js';
import type { Channel, Post } from '#/providers/types/SocialMedia.js';

interface PostListProps {
    channel: Channel;
    source: SocialSource;
}

export function PostList({ channel, source }: PostListProps) {
    const channelId = channel.id;
    const queryKey = ['posts', source, 'posts-of', channelId];
    const select = useCallback(
        (data: InfiniteData<Pageable<Post, PageIndicator>>) =>
            mergeThreadPosts(
                source,
                // The timeline api will not return a blocked status for the channel.
                data.pages.flatMap((x) => x.data).map((x) => ({ ...x, channel })),
            ),
        [source, channel],
    );
    const queryResult = useSuspenseInfiniteQuery({
        queryKey,
        queryFn: async ({ pageParam }) => {
            const id = source === Source.Lens ? channel.feedId : channelId;
            if (!id) return createPageable<Post>(EMPTY_LIST, createIndicator());

            const provider = resolveSocialMediaProvider(source);
            const posts = await provider.getPostsByChannelId(id, createIndicator(undefined, pageParam));

            return posts;
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        select,
    });

    const newItems = usePostNewItems({ queryKey, select, current: queryResult.data });

    const listKey = `${ScrollListKey.Channel}:${channelId}`;

    return (
        <ListInPage
            source={source}
            key={source}
            queryResult={queryResult}
            NoResultsFallbackProps={{ message: <Trans>No posts in this club yet</Trans> }}
            newItems={newItems}
            // The club title bar (60px); on phones the 48px tab row is pinned under it, below the app header.
            newItemsOffsetClassName="[--list-header-offset:calc(var(--mobile-header-offset,54px)+108px)] md:[--list-header-offset:60px]"
            VirtualListProps={{
                listKey,
                computeItemKey: (index, post) => `${post.postId}-${index}`,
                // Legacy comments (`lpt1` posts) render via LegacyCommentTimelineCell so the position pill +
                // sport/match card show up; everything else stays on the generic cell.
                // eslint-disable-next-line react/no-unstable-nested-components -- render prop, not a component
                itemContent: (index, post) =>
                    isLpt1Post(post.metadata.tags) ? (
                        <LegacyCommentTimelineCell key={post.postId} post={post} listKey={listKey} index={index} />
                    ) : (
                        getPostItemContent(index, post, listKey)
                    ),
            }}
        />
    );
}
