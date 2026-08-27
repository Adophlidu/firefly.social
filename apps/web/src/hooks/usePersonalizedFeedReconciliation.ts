'use client';

import type { InfiniteData, QueryKey } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

interface PersonalizedFeedReconciliationOptions<TPage> {
    enabled: boolean;
    feedQueryKey: QueryKey;
    fetchFirstPage: (signal: AbortSignal) => Promise<TPage>;
    reconciliationKey: string;
    refreshQueryKey: QueryKey;
}

interface PersonalizedFeedReconciliationState {
    isPersonalized: boolean;
    isRefreshing: boolean;
}

export function usePersonalizedFeedReconciliation<TPage>({
    enabled,
    feedQueryKey,
    fetchFirstPage,
    reconciliationKey,
    refreshQueryKey,
}: PersonalizedFeedReconciliationOptions<TPage>): PersonalizedFeedReconciliationState {
    const queryClient = useQueryClient();
    const [settledRefresh, setSettledRefresh] = useState<{ key: string; succeeded: boolean }>();
    const isSettled = settledRefresh?.key === reconciliationKey;

    useEffect(() => {
        if (!enabled) return;

        let active = true;
        const refresh = queryClient
            .fetchQuery({
                queryKey: refreshQueryKey,
                meta: { viewerScoped: true },
                retry: false,
                queryFn: ({ signal }) => fetchFirstPage(signal),
            })
            .then((page) => {
                queryClient.setQueryData<InfiniteData<TPage, string>>(feedQueryKey, (previous) => {
                    if (!previous?.pages.length) return previous;
                    return {
                        pageParams: previous.pageParams.slice(0, 1),
                        pages: [page],
                    };
                });
                return true;
            })
            .catch(() => false);

        void refresh.then((succeeded) => {
            if (!active) return;
            setSettledRefresh({ key: reconciliationKey, succeeded });
        });

        return () => {
            active = false;
            void queryClient.cancelQueries({ exact: true, queryKey: refreshQueryKey });
        };
    }, [enabled, feedQueryKey, fetchFirstPage, queryClient, reconciliationKey, refreshQueryKey]);

    return {
        isPersonalized: enabled && isSettled && settledRefresh.succeeded,
        isRefreshing: enabled && !isSettled,
    };
}
