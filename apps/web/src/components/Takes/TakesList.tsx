'use client';

import { Source } from '@dimensiondev/enums';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { type QueryKey, useInfiniteQuery } from '@tanstack/react-query';
import { memo, type ReactNode, useMemo } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { LoadMoreFallback } from '#/components/LoadMoreFallback.js';
import { TakeCell } from '#/components/Takes/TakeCell.js';
import type { Ltp1Context } from '#/helpers/ltp1Contexts.js';
import { readTakeContext } from '#/helpers/ltp1Takes.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
import { getLensTakes, type TakesQuery } from '#/providers/lens/getLensTakes.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface TakeItem {
    post: Post;
    context: Ltp1Context;
}

/**
 * Replies publish through the Firefly Lens account without LTP-1 tags, so they nest
 * under the Take. A feed has no market of its own, so no position snapshot rides along.
 */
const REPLY_COMPOSE_OPTIONS: CommentComposeOptions = {
    lpt1Tags: [],
    lockThread: true,
    useFireflyLensAccount: true,
};

function toTakeItems(posts: Post[]): TakeItem[] {
    return posts.flatMap((post) => {
        const context = readTakeContext(post);
        return context ? [{ post, context }] : [];
    });
}

function renderTakeItem(index: number, { post, context }: TakeItem, listKey: string) {
    return (
        <TakeCell
            key={post.postId}
            post={post}
            context={context}
            listKey={listKey}
            index={index}
            replyComposeOptions={REPLY_COMPOSE_OPTIONS}
        />
    );
}

export interface TakesListProps {
    /**
     * Must start with `['posts', Source.Lens, 'orb-comments']`: publishing a Take
     * invalidates that prefix (`refreshOrbCommentQueries`), so the list refreshes.
     */
    queryKey: QueryKey;
    query: TakesQuery;
    listKey: string;
    /** Private to the signed-in viewer: dropped with the Following caches on logout. */
    viewerScoped?: boolean;
    emptyMessage: ReactNode;
}

/**
 * A flat, newest-first list of Takes for Home and the Firefly profile: every
 * Take shows its card, and replies stay on the post page.
 */
export const TakesList = memo(function TakesList({
    queryKey,
    query,
    listKey,
    viewerScoped = false,
    emptyMessage,
}: TakesListProps) {
    const { data, hasNextPage, fetchNextPage, isFetchingNextPage, isFetching, isError, refetch } = useInfiniteQuery({
        queryKey,
        queryFn: ({ pageParam, signal }) => getLensTakes(query, createIndicator(undefined, pageParam), signal),
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        // A Firefly-app post with the type tags but an unreadable context is not a Take.
        select: (result) => toTakeItems(result.pages.flatMap((page) => page.data)),
        meta: viewerScoped ? { viewerScoped: true } : undefined,
    });

    const queryResult = useMemo(
        () => ({
            data: data ?? [],
            hasNextPage,
            fetchNextPage,
            isFetchingNextPage,
            isFetching,
            isError,
            refetch,
        }),
        [data, hasNextPage, fetchNextPage, isFetchingNextPage, isFetching, isError, refetch],
    );

    return (
        <ListInPage
            source={Source.Lens}
            queryResult={queryResult}
            VirtualListProps={{
                listKey,
                useWindowScroll: true,
                computeItemKey: (index, item) => `${item.post.postId}-${index}`,
                itemContent: (index, item) => renderTakeItem(index, item, listKey),
            }}
            NoResultsFallbackProps={{ message: emptyMessage }}
            // `select` drops posts without a readable context, so a loaded page can show nothing.
            loadMoreFallback={<LoadMoreFallback fetchNextPage={fetchNextPage} />}
        />
    );
});
