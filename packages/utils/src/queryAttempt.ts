/** The slice of a TanStack Query result these helpers read (query or infinite query). */
export interface QueryAttemptState {
    isPending: boolean;
    isError: boolean;
    /** Failed fetches of the current attempt; TanStack resets it on success. */
    failureCount?: number;
}

/**
 * `true` while the query has no result yet and nothing has failed: the first fetch is in flight (or
 * the query is disabled). Unlike `isPending`, a first fetch that failed and is waiting for a retry
 * (TanStack pauses retries while the tab is hidden, and backs off up to 30 s) no longer counts as
 * loading, so a surface can report the failure instead of a skeleton that lasts for every retry.
 */
export function isQueryFirstAttempt(query: QueryAttemptState): boolean {
    return query.isPending && (query.failureCount ?? 0) === 0;
}

/** `true` once the query settled in error or its current attempt has already failed at least once. */
export function hasQueryFailed(query: QueryAttemptState): boolean {
    return query.isError || (query.isPending && (query.failureCount ?? 0) > 0);
}
