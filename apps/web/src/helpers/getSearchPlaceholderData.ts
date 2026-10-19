// this is an improve without changing UI design.
// Add a new loading indicator beside the search keyword will be better if possible.

export function isSearchKeywordContinuation(keyword: unknown, previousKeyword: unknown): boolean {
    return (
        typeof keyword === 'string' &&
        typeof previousKeyword === 'string' &&
        keyword.length > previousKeyword.length &&
        keyword.startsWith(previousKeyword)
    );
}

export function getSearchPlaceholderData<TData>(
    search: string,
    previousData: TData | undefined,
    previousQuery?: { meta?: Record<string, unknown> },
): TData | undefined {
    return isSearchKeywordContinuation(search, previousQuery?.meta?.search) ? previousData : undefined;
}
