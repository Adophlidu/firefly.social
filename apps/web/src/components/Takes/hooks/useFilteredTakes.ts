import type { InfiniteQueryResultLike } from '@dimensiondev/ui/ListInPage';
import { useQueries } from '@tanstack/react-query';
import { useEffect, useMemo, useRef } from 'react';

import {
    resolveTakeAuthorAccount,
    takeLiveBadgeQueryOptions,
    toTakeLiveBadgeState,
} from '#/components/Takes/hooks/useTakeLiveBadge.js';
import { hasTakeBadgeSnapshot, resolveTakeBadgeTarget } from '#/helpers/ltp1TakeBadges.js';
import { readTakeContext, type TakeTarget } from '#/helpers/ltp1Takes.js';
import {
    EMPTY_TAKES_FILTER,
    isTakesFilterActive,
    needsTakeLiveState,
    resolvePageBadgeTarget,
    resolveTakeFilterVerdict,
    selectFilteredTakes,
} from '#/helpers/ltp1TakesFilter.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { type TakesFilterSurface, useTakesFilterStore } from '#/store/useTakesFilterStore.js';

/** Below this many matches the filtered list keeps loading pages on its own... */
const MIN_VISIBLE_TAKES = 10;
/** ...but at most this many pages per filter change; scrolling to the end loads more. */
const MAX_AUTO_PAGES = 5;

interface UseFilteredTakesOptions {
    surface?: TakesFilterSurface;
    /** Resets the filter when the list is mounted for another page. */
    scopeKey: string;
    target?: TakeTarget;
    queryResult: InfiniteQueryResultLike<Post>;
}

/**
 * Applies the Takes tab filter to the loaded posts on the client, reusing the
 * live badge queries for "Only users with positions". Posts after the first
 * undecided one stay hidden until it resolves, and sparse matches pull further
 * pages (bounded) while the list shows its loading state.
 */
export function useFilteredTakes({
    surface,
    scopeKey,
    target,
    queryResult,
}: UseFilteredTakesOptions): InfiniteQueryResultLike<Post> {
    const filter = useTakesFilterStore((state) => (surface ? state.filters[surface] : EMPTY_TAKES_FILTER));
    const resetFilter = useTakesFilterStore((state) => state.resetFilter);
    const isActive = isTakesFilterActive(filter);

    const posts = queryResult.data;
    const contexts = useMemo(() => posts.map((post) => readTakeContext(post)), [posts]);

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
    }, [filter]);

    const shouldFetchMore =
        isActive && !pending && visible.length < MIN_VISIBLE_TAKES && hasNextPage && autoPages.current < MAX_AUTO_PAGES;
    useEffect(() => {
        if (!shouldFetchMore || isFetching || isFetchingNextPage) return;
        autoPages.current += 1;
        void fetchNextPage();
    }, [shouldFetchMore, isFetching, isFetchingNextPage, fetchNextPage]);

    return useMemo(
        () => ({
            ...queryResult,
            data: isActive ? visible : posts,
            isFetching: isFetching || (isActive && (pending || shouldFetchMore)),
        }),
        [queryResult, isActive, visible, posts, isFetching, pending, shouldFetchMore],
    );
}
