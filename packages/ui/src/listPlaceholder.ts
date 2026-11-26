export type ListPlaceholder = 'list' | 'loading' | 'error' | 'load-more' | 'empty';

interface ListPlaceholderInput {
    itemCount: number;
    isFetching: boolean;
    isError: boolean;
    hasNextPage: boolean;
    /** The list has a load-more affordance for an empty result (`ListInPage`'s `loadMoreFallback`). */
    canLoadMore: boolean;
}

/**
 * What `ListInPage` renders. A list that filters its pages on the client can load a page with nothing
 * left to show while later pages still hold items; Virtuoso's `endReached` never fires for an empty
 * list, so such a list offers to load more and keeps the empty state for when there is no next page.
 */
export function resolveListPlaceholder({
    itemCount,
    isFetching,
    isError,
    hasNextPage,
    canLoadMore,
}: ListPlaceholderInput): ListPlaceholder {
    if (itemCount > 0) return 'list';
    // An empty list that is still fetching is not a settled "no results" state —
    // otherwise RSC partial seeds flash the empty message before the client refill.
    if (isFetching) return 'loading';
    if (isError) return 'error';
    if (hasNextPage && canLoadMore) return 'load-more';
    return 'empty';
}
