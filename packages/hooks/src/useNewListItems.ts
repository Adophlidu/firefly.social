import { findNewListItems } from '@dimensiondev/utils/findNewListItems';
import { hashKey, type InfiniteData, type QueryKey, skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';

export interface UseNewListItemsOptions<TPage, TItem> {
    /** Key of the list's infinite query; its registered queryFn fetches the head page. */
    queryKey: QueryKey;
    /** The same select the list passes to its infinite query, so keys match. Keep it and the getters stable. */
    select: (data: InfiniteData<TPage>) => TItem[];
    /** Items the list currently renders. */
    current: readonly TItem[];
    getKey: (item: TItem) => string;
    /** Pass for ranked feeds so reshuffled older items are not reported as new. */
    getTimestamp?: (item: TItem) => number | undefined;
    /** Poll interval in ms. */
    interval?: number;
    enabled?: boolean;
}

export interface NewListItems<TItem> {
    items: TItem[];
    /** Replaces the list with the fetched head page. Scrolling is the caller's job. */
    apply: () => void;
}

const DEFAULT_INTERVAL = 60_000;

interface HeadSnapshot<TPage> {
    page: TPage;
    pageParam: unknown;
}

/**
 * Polls the head page of an infinite list without touching it, and reports the items the list
 * does not show yet. Polls on an interval while the tab is visible, and once more whenever the
 * tab comes back; the first interval poll waits one interval after mount.
 */
export function useNewListItems<TPage, TItem>({
    queryKey: queryKeyProp,
    select,
    current,
    getKey,
    getTimestamp,
    interval = DEFAULT_INTERVAL,
    enabled = true,
}: UseNewListItemsOptions<TPage, TItem>): NewListItems<TItem> {
    const queryClient = useQueryClient();
    // Callers often rebuild the key array each render; keep one reference per key content.
    const keyHash = hashKey(queryKeyProp);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by content through keyHash
    const queryKey = useMemo(() => queryKeyProp, [keyHash]);

    const headKey = useMemo(() => [...queryKey, '$head'], [queryKey]);

    // The list was fetched just now; arm polling after one interval, or as soon as the tab comes back.
    const [armed, setArmed] = useState(false);
    useEffect(() => {
        if (!enabled || armed) return;
        const arm = () => setArmed(true);
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') arm();
        };
        const timer = setTimeout(arm, interval);
        document.addEventListener('visibilitychange', onVisibilityChange);
        return () => {
            clearTimeout(timer);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [enabled, armed, interval]);

    const headQuery = useQuery({
        queryKey: headKey,
        queryFn: async ({ signal, meta }): Promise<HeadSnapshot<TPage> | null> => {
            const previous = queryClient.getQueryData<HeadSnapshot<TPage> | null>(headKey) ?? null;
            const listQuery = queryClient.getQueryCache().find({ queryKey, exact: true });
            if (!listQuery) return null;
            // The list is loading a page; skip this round instead of dropping the last result.
            if (listQuery.state.fetchStatus === 'fetching') return previous;

            const { queryFn } = listQuery.options;
            if (!queryFn || queryFn === skipToken) return null;
            // Infinite observers store initialPageParam on the query options at runtime; it is not in QueryOptions' type.
            const pageParam = 'initialPageParam' in listQuery.options ? listQuery.options.initialPageParam : undefined;

            const page = (await queryFn({
                client: queryClient,
                queryKey,
                signal,
                meta: listQuery.options.meta ?? meta,
                pageParam,
                direction: 'forward',
            })) as TPage;
            return { page, pageParam };
        },
        enabled: enabled && armed && current.length > 0,
        refetchInterval: interval,
        refetchIntervalInBackground: false,
        // Tab resume (focusManager listens to visibilitychange) always polls, however fresh the last poll is.
        refetchOnWindowFocus: 'always',
        staleTime: interval,
        gcTime: 0,
        retry: false,
    });

    const head = headQuery.data;

    // Compare with `current` only: the list's dataUpdatedAt also moves on next-page loads and like patches.
    const items = useMemo(() => {
        if (!head) return [];
        const headItems = select({ pages: [head.page], pageParams: [head.pageParam] });
        return findNewListItems(headItems, current, { getKey, getTimestamp });
    }, [head, current, select, getKey, getTimestamp]);

    const apply = useCallback(() => {
        if (!head) return;
        queryClient.setQueryData<InfiniteData<TPage>>(queryKey, {
            pages: [head.page],
            pageParams: [head.pageParam],
        });
    }, [head, queryClient, queryKey]);

    return { items, apply };
}
