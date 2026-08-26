import { delay } from '@dimensiondev/utils/delay';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    INITIAL_PAGEABLE_PARAM,
} from '@dimensiondev/utils/pageable';
import { parseJson } from '@dimensiondev/utils/parseJson';
import { type InfiniteData, useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';

export interface MultiInfiniteQuery<T> {
    key: string;
    queryFn: (options: { pageParam?: string; signal?: AbortSignal }) => Promise<T>;
    initialPageParam?: PageIndicator;
    timeout?: number;
}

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
    },
) {
    type PageParams = Record<string, PageIndicator>;
    const formatter = options?.formatter;

    return {
        queryKey,
        async queryFn({ pageParam }: { pageParam: string }) {
            const parsePageParam = parseJson<PageParams>(pageParam) ?? {};
            const queryFns = queries.map(async (query) => {
                const indicator = parsePageParam[query.key];
                if (!indicator) return null;
                const signal = query.timeout ? AbortSignal.timeout(query.timeout) : undefined;
                // On timeout, resolve with the *same* indicator as the next one instead of
                // omitting the key. An omitted key JSON.stringifies away and reads back as
                // "this source has no more pages" (see getNextPageParam below), which would
                // permanently amputate a source that merely timed out once. Reusing the
                // current indicator makes the next page retry it instead of dropping it for
                // the rest of the session (this hook's timeout was previously removed
                // entirely for this exact reason, see PR #5604).
                const timeout = query.timeout
                    ? delay(query.timeout).then(() => [
                          { key: query.key, result: createPageable<unknown>([], indicator, indicator) as T },
                      ])
                    : null;
                const indicatorId = indicator.id === INITIAL_PAGEABLE_PARAM ? undefined : indicator.id;
                return Promise.race(
                    compact([
                        timeout,
                        query
                            .queryFn({ pageParam: indicatorId, signal })
                            .then((result) => [{ key: query.key, result }]),
                    ]),
                );
            });
            const settled = await Promise.allSettled(queryFns);
            const results = compact(settled.flatMap((x) => (x.status === 'fulfilled' ? x.value : null)));
            const strIndicator = createIndicator(undefined, pageParam);
            const strNextIndicator = createNextIndicator(
                strIndicator,
                JSON.stringify(
                    results.reduce<PageParams>(
                        (acc, { key, result }) => ({
                            ...acc,
                            [key]: result?.nextIndicator as PageIndicator,
                        }),
                        {},
                    ),
                ),
            );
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
    },
) {
    return useSuspenseInfiniteQuery({
        ...getMultiInfiniteQueryPageableFetchOptions<D, T>(queryKey, queries, { formatter: options?.formatter }),
        select,
        staleTime: options?.staleTime,
        gcTime: options?.gcTime,
        initialData: options?.initialData,
    });
}
