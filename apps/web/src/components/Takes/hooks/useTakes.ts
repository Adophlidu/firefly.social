import type { InfiniteQueryResultLike } from '@dimensiondev/ui/ListInPage';
import { createIndicator, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { type InfiniteData, type QueryKey, useInfiniteQuery, useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { type TakesNarrowing, useFilteredTakes } from '#/components/Takes/hooks/useFilteredTakes.js';
import { type TakeListItem, toTakeListItem } from '#/helpers/takes/take.js';
import { getLensTakes, type TakesQuery } from '#/providers/lens/getLensTakes.js';
import type { Post } from '#/providers/types/SocialMedia.js';

type TakesPage = Pageable<Post, PageIndicator>;

/** The options both infinite-query hooks accept, without their generics. */
interface TakesInfiniteQueryOptions {
    queryKey: QueryKey;
    queryFn: (context: { pageParam: string; signal: AbortSignal }) => Promise<TakesPage>;
    initialPageParam: string;
    getNextPageParam: (lastPage: TakesPage) => string | undefined;
    select: (data: InfiniteData<TakesPage, string>) => TakeListItem[];
    meta?: Record<string, unknown>;
}

interface TakesInfiniteQueryResult extends Omit<InfiniteQueryResultLike<TakeListItem>, 'data'> {
    data: TakeListItem[] | undefined;
}

type TakesInfiniteQueryHook = (options: TakesInfiniteQueryOptions) => TakesInfiniteQueryResult;

// Stable `select`s: TanStack re-runs `select` whenever its identity changes, which would parse
// every context again and hand the cells new objects on each render.
function selectTakes(data: InfiniteData<TakesPage, string>): TakeListItem[] {
    return selectTakesAndComments(data).filter((item) => item.kind === 'take');
}

function selectTakesAndComments(data: InfiniteData<TakesPage, string>): TakeListItem[] {
    return data.pages.flatMap((page) => page.data).map(toTakeListItem);
}

export interface UseTakesOptions {
    /**
     * A `takeQueryKeys` key: publishing a Take invalidates `takeQueryKeys.lists()`
     * (`refreshTakeQueries`), so the list refreshes.
     */
    queryKey: QueryKey;
    query: TakesQuery;
    /**
     * Keep the posts that are not Takes as plain comments (`toTakeListItem`).
     * A surface does; a feed lists Takes only.
     */
    withComments?: boolean;
    /** Private to the signed-in viewer: dropped with the Following caches on logout. */
    viewerScoped?: boolean;
    /**
     * Suspend until the first page has loaded, and throw a first-page error to the
     * nearest error boundary. The surfaces do: their parents show `<Loading />` in
     * place of the whole tab, compose entry included. A feed renders its own
     * skeleton and inline error instead. Must not change while the list is mounted.
     */
    suspense?: boolean;
    /** A surface's client-side narrowing: its tab filter and `acceptItem` (`useFilteredTakes`). */
    narrowing?: TakesNarrowing;
}

/**
 * The one entry point of every Takes list (Home, profile and the three
 * surfaces): the infinite Lens query (`getLensTakes`), every post classified
 * once (`toTakeListItem`), and the surface's narrowing on top.
 */
export function useTakes({
    queryKey,
    query,
    withComments = false,
    viewerScoped = false,
    suspense = false,
    narrowing,
}: UseTakesOptions): InfiniteQueryResultLike<TakeListItem> {
    // `suspense` is fixed for a mounted list (each caller passes a constant), so every render
    // calls the same hook.
    const useTakesInfiniteQuery: TakesInfiniteQueryHook = suspense ? useSuspenseInfiniteQuery : useInfiniteQuery;
    const { data, hasNextPage, fetchNextPage, isFetchingNextPage, isFetching, isError, refetch } =
        useTakesInfiniteQuery({
            queryKey,
            queryFn: ({ pageParam, signal }) => getLensTakes(query, createIndicator(undefined, pageParam), signal),
            initialPageParam: '',
            getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
            select: withComments ? selectTakesAndComments : selectTakes,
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

    return useFilteredTakes({ ...narrowing, queryResult });
}
