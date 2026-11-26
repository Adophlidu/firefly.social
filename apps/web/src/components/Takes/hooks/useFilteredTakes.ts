import type { InfiniteQueryResultLike } from '@dimensiondev/ui/ListInPage';
import { useQueries } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef } from 'react';

import {
    resolveTakeAuthorAccount,
    takeLiveBadgeQueryOptions,
    toTakeLiveBadgeState,
} from '#/components/Takes/hooks/useTakeLiveBadge.js';
import { getTakeListItemContext, type TakeListItem, type TakeTarget } from '#/helpers/takes/take.js';
import { readTakeBadgeSnapshot, resolveTakeBadgeTarget } from '#/helpers/takes/takeBadges.js';
import {
    EMPTY_TAKES_FILTER,
    isTakesFilterActive,
    needsTakeLiveState,
    resolvePageBadgeTarget,
    resolveTakeFilterVerdict,
    resolveTakeSnapshotTarget,
    selectFilteredTakes,
} from '#/helpers/takes/takesFilter.js';
import { type TakesFilterSurface, useTakesFilterStore } from '#/store/useTakesFilterStore.js';

/** Below this many matches the filtered list keeps loading pages on its own... */
const MIN_VISIBLE_TAKES = 10;
/** ...but at most this many pages per filter change or Load more; scrolling to the end loads more. */
const MAX_AUTO_PAGES = 5;

export interface TakesNarrowing {
    surface?: TakesFilterSurface;
    /** Resets the filter when the list is mounted for another page. */
    scopeKey: string;
    target?: TakeTarget;
    /** Drops items the query matched but the page does not list (e.g. a same-symbol token on a symbol query). */
    acceptItem?: (item: TakeListItem) => boolean;
}

interface UseFilteredTakesOptions extends Partial<TakesNarrowing> {
    queryResult: InfiniteQueryResultLike<TakeListItem>;
}

/**
 * Applies `acceptItem` and the Takes tab filter to the loaded items on the
 * client, reusing the live badge queries for "Only users with positions".
 * Items after the first undecided one stay hidden until it resolves, and sparse
 * matches pull further pages (bounded) while the list shows its loading state.
 * Without a surface or `acceptItem` (the feeds) the query result passes through.
 */
export function useFilteredTakes({
    surface,
    scopeKey = '',
    target,
    acceptItem,
    queryResult,
}: UseFilteredTakesOptions): InfiniteQueryResultLike<TakeListItem> {
    const filter = useTakesFilterStore((state) => (surface ? state.filters[surface] : EMPTY_TAKES_FILTER));
    const resetFilter = useTakesFilterStore((state) => state.resetFilter);
    const isActive = isTakesFilterActive(filter);

    const items = useMemo(
        () => (acceptItem ? queryResult.data.filter(acceptItem) : queryResult.data),
        [queryResult.data, acceptItem],
    );
    const isNarrowed = isActive || !!acceptItem;

    useEffect(() => {
        if (!surface) return;
        resetFilter(surface);
        return () => resetFilter(surface);
    }, [surface, scopeKey, resetFilter]);

    // The live lookups only decide the filter; with it off (and on every feed) none are needed.
    const lookups = useMemo(() => {
        const pageTarget = resolvePageBadgeTarget(target);
        return (isActive ? items : []).map((item) => {
            const context = getTakeListItemContext(item);
            const badgeTarget = context ? resolveTakeBadgeTarget(context) : pageTarget;
            return {
                author: resolveTakeAuthorAccount(item.post),
                target: badgeTarget,
                // What the cell checks the post's snapshot against (`TakeAuthorBadge`, `TakeSnapshotBadge`).
                snapshotTarget: context ? resolveTakeSnapshotTarget(badgeTarget, pageTarget) : pageTarget,
                needsLive: needsTakeLiveState(filter, context),
            };
        });
    }, [items, target, filter, isActive]);

    const live = useQueries({
        queries: lookups.map(({ author, target: badgeTarget, needsLive }) => {
            const options = takeLiveBadgeQueryOptions(author, badgeTarget);
            return { ...options, enabled: needsLive && options.enabled !== false };
        }),
    });

    const { visible, pending } = useMemo(() => {
        if (!isActive) return { visible: items, pending: false };
        const verdicts = items.map((item, index) => {
            const { author, target: badgeTarget, snapshotTarget } = lookups[index];
            // An author or target that cannot be looked up resolves like an author without a wallet.
            const state =
                author && badgeTarget ? toTakeLiveBadgeState(live[index]) : ({ status: 'no-wallet' } as const);
            return resolveTakeFilterVerdict({
                filter,
                context: getTakeListItemContext(item),
                live: state,
                hasSnapshot: !!snapshotTarget && !!readTakeBadgeSnapshot(item.post, snapshotTarget),
            });
        });
        return selectFilteredTakes(items, verdicts);
    }, [isActive, items, lookups, live, filter]);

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
