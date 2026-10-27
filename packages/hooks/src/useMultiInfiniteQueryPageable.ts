import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    INITIAL_PAGEABLE_PARAM,
} from '@dimensiondev/utils/pageable';
import { parseJson } from '@dimensiondev/utils/parseJson';
import { type InfiniteData, type QueryMeta, useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';

export interface MultiInfiniteQuery<T> {
    key: string;
    queryFn: (options: { pageParam?: string; indicator?: PageIndicator; signal?: AbortSignal }) => Promise<T>;
    initialPageParam?: PageIndicator;
    timeout?: number;
}

export interface PageableQueryFailure {
    /** The failing query's `key` (e.g. the source it fetches). */
    key: string;
    /** The provider's rejection, or a TimeoutError when its deadline won the race. */
    error: Error;
}

/**
 * Thrown when every active provider fails or times out on the initial page. The message
 * keeps the stable prefix plus one `key: ErrorName` pair per failure, so reports group by
 * cause instead of one fingerprint per incident; `failures` carries the underlying errors.
 */
export class AllPageableQueriesFailedError extends Error {
    readonly failures: readonly PageableQueryFailure[];

    constructor(failures: readonly PageableQueryFailure[]) {
        super(
            failures.length > 0
                ? `All pageable queries failed. (${failures.map((failure) => `${failure.key}: ${failure.error.name}`).join(', ')})`
                : 'All pageable queries failed.',
        );
        this.name = 'AllPageableQueriesFailedError';
        this.failures = failures;
    }
}

interface RetryablePageIndicator extends PageIndicator {
    failureCount?: number;
}

const MAX_FAILED_CURSOR_RETRIES = 1;

/**
 * Builds the fetch-level options (queryKey / queryFn / pagination) shared by the
 * `useMultiInfiniteQueryPageable` client hook and any server-side
 * `prefetchInfiniteQuery`. A single source of truth guarantees the dehydrated cache
 * matches the key and page shape the hook reads back, so a server-prefetched
 * multi-source list hydrates without an extra refetch.
 */
export function getMultiInfiniteQueryPageableFetchOptions<D, T extends Pageable<D, PageIndicator>>(
    queryKey: unknown[],
    queries: Array<MultiInfiniteQuery<T>>,
    options?: {
        formatter?: (data: D[]) => D[];
        meta?: QueryMeta;
        throwOnAllFailed?: boolean;
    },
) {
    type PageParams = Record<string, RetryablePageIndicator>;
    const formatter = options?.formatter;

    return {
        queryKey,
        async queryFn({ pageParam, signal: parentSignal }: { pageParam: string; signal?: AbortSignal }) {
            if (parentSignal?.aborted) throw parentSignal.reason;

            const parsePageParam = parseJson<PageParams>(pageParam) ?? {};
            const queryFns = queries.map(async (query) => {
                const indicator = parsePageParam[query.key];
                if (!indicator) return null;
                const indicatorId = indicator.id === INITIAL_PAGEABLE_PARAM ? undefined : indicator.id;
                const queryIndicator =
                    indicator.id === INITIAL_PAGEABLE_PARAM
                        ? createIndicator(undefined, '', indicator.size)
                        : indicator;
                const controller = new AbortController();
                let timeoutId: ReturnType<typeof setTimeout> | undefined;
                const timedOut = query.timeout
                    ? new Promise<null>((resolve) => {
                          timeoutId = setTimeout(() => {
                              controller.abort(new DOMException('The provider request timed out.', 'TimeoutError'));
                              resolve(null);
                          }, query.timeout);
                      })
                    : undefined;
                let handleParentAbort: (() => void) | undefined;
                const parentAborted = parentSignal
                    ? new Promise<never>((_resolve, reject) => {
                          handleParentAbort = () => {
                              controller.abort(parentSignal.reason);
                              reject(parentSignal.reason);
                          };
                          if (parentSignal.aborted) handleParentAbort();
                          else parentSignal.addEventListener('abort', handleParentAbort, { once: true });
                      })
                    : undefined;
                // Start through a resolved promise so a provider that throws
                // synchronously still reaches the shared timer/listener cleanup.
                const result = Promise.resolve()
                    .then(() =>
                        query.queryFn({
                            pageParam: indicatorId,
                            indicator: queryIndicator,
                            signal: controller.signal,
                        }),
                    )
                    .then((result) => [{ key: query.key, result }]);

                return Promise.race(compact([result, timedOut, parentAborted])).finally(() => {
                    if (timeoutId !== undefined) clearTimeout(timeoutId);
                    if (handleParentAbort) parentSignal?.removeEventListener('abort', handleParentAbort);
                });
            });
            const settled = await Promise.allSettled(queryFns);
            if (parentSignal?.aborted) throw parentSignal.reason;
            const results = compact(settled.flatMap((x) => (x.status === 'fulfilled' ? x.value : null)));
            const activeQueryCount = Object.keys(parsePageParam).length;
            const isInitialRequest = Object.values(parsePageParam).every(
                (indicator) => indicator.id === INITIAL_PAGEABLE_PARAM,
            );
            if (options?.throwOnAllFailed && isInitialRequest && activeQueryCount > 0 && results.length === 0) {
                const failures = queries.flatMap((query, index) => {
                    const outcome = settled[index];
                    if (!outcome) return [];
                    if (outcome.status === 'rejected') {
                        const reason = outcome.reason;
                        return [
                            { key: query.key, error: reason instanceof Error ? reason : new Error(String(reason)) },
                        ];
                    }
                    // A null outcome means the deadline won the race: the provider itself never settled.
                    return outcome.value === null
                        ? [
                              {
                                  key: query.key,
                                  error: new DOMException('The provider request timed out.', 'TimeoutError'),
                              },
                          ]
                        : [];
                });
                throw new AllPageableQueriesFailedError(failures);
            }
            // A provider can fail independently from the rest of the aggregate. Retain its
            // cursor for one recovery attempt, then remove it so an in-view infinite-list
            // footer cannot create an unbounded automatic retry loop during an outage.
            const nextPageParams = { ...parsePageParam };
            const successfulKeys = new Set(results.map(({ key }) => key));
            for (const query of queries) {
                const indicator = parsePageParam[query.key];
                if (!indicator || successfulKeys.has(query.key)) continue;

                const failureCount = (indicator.failureCount ?? 0) + 1;
                if (failureCount > MAX_FAILED_CURSOR_RETRIES) delete nextPageParams[query.key];
                else nextPageParams[query.key] = { ...indicator, failureCount };
            }

            for (const { key, result } of results) {
                if (result.nextIndicator) nextPageParams[key] = result.nextIndicator;
                else delete nextPageParams[key];
            }

            const strIndicator = createIndicator(undefined, pageParam);
            const strNextIndicator = createNextIndicator(strIndicator, JSON.stringify(nextPageParams));
            const data = results.reduce<D[]>((acc, x) => acc.concat(x.result.data), []);
            return createPageable<D>(formatter ? formatter(data) : data, strIndicator, strNextIndicator) as T;
        },
        getNextPageParam(lastPage: T) {
            const next = parseJson<PageParams>(lastPage.nextIndicator?.id);
            if (!next) return;
            if (compact(Object.values(next)).length <= 0) return;
            return JSON.stringify(next);
        },
        initialPageParam: JSON.stringify(
            queries.reduce<PageParams>(
                (acc, query) => ({
                    ...acc,
                    [query.key]: query.initialPageParam ?? createIndicator(undefined, INITIAL_PAGEABLE_PARAM),
                }),
                {},
            ),
        ),
        ...(options?.meta === undefined ? {} : { meta: options.meta }),
    };
}

export function useMultiInfiniteQueryPageable<D, T extends Pageable<D, PageIndicator>>(
    queryKey: unknown[],
    queries: Array<MultiInfiniteQuery<T>>,
    select: (data: InfiniteData<T>) => D[],
    options?: {
        staleTime?: number;
        gcTime?: number;
        formatter?: (data: D[]) => D[];
        initialData?: InfiniteData<T, string>;
        initialDataUpdatedAt?: number;
        meta?: QueryMeta;
        throwOnAllFailed?: boolean;
    },
) {
    return useSuspenseInfiniteQuery({
        ...getMultiInfiniteQueryPageableFetchOptions<D, T>(queryKey, queries, {
            formatter: options?.formatter,
            meta: options?.meta,
            throwOnAllFailed: options?.throwOnAllFailed,
        }),
        select,
        ...(options?.staleTime === undefined ? {} : { staleTime: options.staleTime }),
        ...(options?.gcTime === undefined ? {} : { gcTime: options.gcTime }),
        ...(options?.initialData === undefined ? {} : { initialData: options.initialData }),
        ...(options?.initialDataUpdatedAt === undefined ? {} : { initialDataUpdatedAt: options.initialDataUpdatedAt }),
    });
}
