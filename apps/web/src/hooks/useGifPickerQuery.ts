import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import type { GifItem, GifPickerResult } from '@dimensiondev/ui/gifPickerTypes';
import { useLingui } from '@lingui/react/macro';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { useGifPickerResult } from '#/hooks/useGifPickerResult.js';

/** Long enough that typing a word is one request, short enough to feel immediate. */
const GIF_SEARCH_DEBOUNCE_MS = 300;

/** Reopening the picker within the minute serves the last results from cache. */
const GIF_QUERY_STALE_TIME = 60_000;

export interface GifPage<TRaw, TPageParam> {
    data: TRaw[];
    /** Cursor of the next page, or null once the listing is exhausted. */
    next: TPageParam | null;
}

interface UseGifPickerQueryOptions<TRaw, TPageParam> {
    /** Identifies the listing (provider, tab, …); the effective keyword is appended. */
    queryKey: readonly unknown[];
    /**
     * Maps the debounced search text to the term to query with — where an empty
     * box falls back to a category, or a tab ignores keywords. Identity by default.
     */
    resolveKeyword?: (debouncedQuery: string) => string;
    initialPageParam: TPageParam;
    fetchPage: (options: {
        pageParam: TPageParam;
        keyword: string;
        signal: AbortSignal;
    }) => Promise<GifPage<TRaw, TPageParam>>;
    toItem: (raw: TRaw) => GifItem<TRaw>;
    /** Nothing is fetched while the picker is closed. */
    enabled: boolean;
}

export interface GifPickerQuery<TRaw> {
    /** Live search text, straight from the input. */
    query: string;
    onQueryChange: (query: string) => void;
    /** The term the current page was fetched with, after `resolveKeyword`. */
    keyword: string;
    result: GifPickerResult<TRaw>;
    errorText: string | null;
    onRetry: () => void;
}

/**
 * The search box state, debounce, paging and error handling every GIF picker
 * needs, leaving each provider adapter with only its own keys and mapping.
 */
export function useGifPickerQuery<TRaw, TPageParam>({
    queryKey,
    resolveKeyword,
    initialPageParam,
    fetchPage,
    toItem,
    enabled,
}: UseGifPickerQueryOptions<TRaw, TPageParam>): GifPickerQuery<TRaw> {
    const { t } = useLingui();
    const [query, setQuery] = useState('');
    const debouncedQuery = useDebouncedValue(query, GIF_SEARCH_DEBOUNCE_MS);
    const keyword = resolveKeyword ? resolveKeyword(debouncedQuery) : debouncedQuery;

    const gifsQuery = useInfiniteQuery({
        initialPageParam,
        queryKey: [...queryKey, keyword],
        // TanStack types pageParam through a conditional that stays deferred inside a
        // generic wrapper, so it arrives as unknown here. initialPageParam and
        // getNextPageParam are both TPageParam, so that is what it holds at runtime.
        queryFn: ({ pageParam, signal }) => fetchPage({ pageParam: pageParam as TPageParam, keyword, signal }),
        getNextPageParam: (lastPage) => lastPage.next ?? undefined,
        select: (data) => data.pages.flatMap((page) => page.data.map(toItem)),
        enabled,
        staleTime: GIF_QUERY_STALE_TIME,
    });

    const result = useGifPickerResult(gifsQuery);
    const { error, refetch } = gifsQuery;

    const onRetry = useCallback(() => void refetch(), [refetch]);

    return {
        query,
        onQueryChange: setQuery,
        keyword,
        result,
        errorText: error ? t`GIFs could not be loaded` : null,
        onRetry,
    };
}
