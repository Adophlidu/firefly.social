import type { InfiniteQueryResultLike } from '@dimensiondev/ui/ListInPage';
import { useQueries } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef } from 'react';

import {
    resolveTakeAuthorAccount,
    takeLiveBadgeQueryOptions,
    toTakeLiveBadgeState,
} from '#/components/Takes/hooks/useTakeLiveBadge.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import { readTakeContext, type TakeTarget } from '#/helpers/takes/take.js';
import { hasTakeBadgeSnapshot, resolveTakeBadgeTarget } from '#/helpers/takes/takeBadges.js';
import {
    EMPTY_TAKES_FILTER,
    isTakesFilterActive,
    needsTakeLiveState,
    resolvePageBadgeTarget,
    resolveTakeFilterVerdict,
    selectFilteredTakes,
} from '#/helpers/takes/takesFilter.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { type TakesFilterSurface, useTakesFilterStore } from '#/store/useTakesFilterStore.js';

/** Below this many matches the filtered list keeps loading pages on its own... */
const MIN_VISIBLE_TAKES = 10;
/** ...but at most this many pages per filter change or Load more; scrolling to the end loads more. */
const MAX_AUTO_PAGES = 5;

interface UseFilteredTakesOptions {
    surface?: TakesFilterSurface;
    /** Resets the filter when the list is mounted for another page. */
    scopeKey: string;
    target?: TakeTarget;
    /** Drops posts the query matched but the page does not list (e.g. a same-symbol token on a symbol query). */
    acceptPost?: (post: Post, context: Ltp1Context | null) => boolean;
    queryResult: InfiniteQueryResultLike<Post>;
}

/**
 * Applies `acceptPost` and the Takes tab filter to the loaded posts on the
 * client, reusing the live badge queries for "Only users with positions".
 * Posts after the first undecided one stay hidden until it resolves, and sparse
 * matches pull further pages (bounded) while the list shows its loading state.
 */
export function useFilteredTakes({
    surface,
    scopeKey,
    target,
    acceptPost,
    queryResult,
}: UseFilteredTakesOptions): InfiniteQueryResultLike<Post> {
    const filter = useTakesFilterStore((state) => (surface ? state.filters[surface] : EMPTY_TAKES_FILTER));
    const resetFilter = useTakesFilterStore((state) => state.resetFilter);
    const isActive = isTakesFilterActive(filter);

    const { posts, contexts } = useMemo(() => {
        const all = queryResult.data.map((post) => ({ post, context: readTakeContext(post) }));
        const accepted = acceptPost ? all.filter(({ post, context }) => acceptPost(post, context)) : all;
        return { posts: accepted.map(({ post }) => post), contexts: accepted.map(({ context }) => context) };
    }, [queryResult.data, acceptPost]);
    const isNarrowed = isActive || !!acceptPost;

    useEffect(() => {
        if (!surface) return;
        resetFilter(surface);
        return () => resetFilter(surface);
    }, [surface, scopeKey, resetFilter]);

    const lookups = useMemo(
        () =>
            posts.map((post, index) => {
                const context = contexts[index];
                const badgeTarget = context ? resolveTakeBadgeTarget(context) : resolvePageBadgeTarget(target);
                return {
                    author: resolveTakeAuthorAccount(post),
                    target: badgeTarget,
                    needsLive: isActive && needsTakeLiveState(filter, context),
                };
            }),
        [posts, contexts, target, filter, isActive],
    );

    const live = useQueries({
        queries: lookups.map(({ author, target: badgeTarget, needsLive }) => {
            const options = takeLiveBadgeQueryOptions(author, badgeTarget);
            return { ...options, enabled: needsLive && options.enabled !== false };
        }),
    });

    const { visible, pending } = useMemo(() => {
        if (!isActive) return { visible: posts, pending: false };
        const verdicts = posts.map((post, index) => {
            const { author, target: badgeTarget } = lookups[index];
            // An author or target that cannot be looked up resolves like an author without a wallet.
            const state =
                author && badgeTarget ? toTakeLiveBadgeState(live[index]) : ({ status: 'no-wallet' } as const);
            return resolveTakeFilterVerdict({
                filter,
                context: contexts[index],
                live: state,
                hasSnapshot: !!badgeTarget && hasTakeBadgeSnapshot(post, badgeTarget.family),
            });
        });
        return selectFilteredTakes(posts, verdicts);
    }, [isActive, posts, lookups, live, filter, contexts]);

    const { hasNextPage, isFetching, isFetchingNextPage, fetchNextPage } = queryResult;
    const autoPages = useRef(0);
    useEffect(() => {
        autoPages.current = 0;
    }, [filter, scopeKey]);

    const shouldFetchMore =
        isNarrowed &&
        !pending &&
        visible.length < MIN_VISIBLE_TAKES &&
        hasNextPage &&
        autoPages.current < MAX_AUTO_PAGES;
    useEffect(() => {
        if (!shouldFetchMore || isFetching || isFetchingNextPage) return;
        autoPages.current += 1;
        void fetchNextPage();
    }, [shouldFetchMore, isFetching, isFetchingNextPage, fetchNextPage]);

    // Loading more by hand (the list's Load more or its footer) grants another round of auto pages.
    const fetchMore = useCallback(() => {
        autoPages.current = 0;
        return fetchNextPage();
    }, [fetchNextPage]);

    return useMemo(
        () => ({
            ...queryResult,
            data: visible,
            fetchNextPage: fetchMore,
            isFetching: isFetching || (isNarrowed && (pending || shouldFetchMore)),
        }),
        [queryResult, isNarrowed, visible, fetchMore, isFetching, pending, shouldFetchMore],
    );
}
