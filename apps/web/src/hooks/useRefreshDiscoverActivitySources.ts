'use client';

import type { Source } from '@dimensiondev/enums';
import { createNextIndicator, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { parseJson } from '@dimensiondev/utils/parseJson';
import type { InfiniteData, QueryKey } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import type { ActivitiesItem } from '#/providers/types/Firefly.js';

type ActivitySource = Source.Article | Source.DAOs;
type ActivityPage = Pageable<ActivitiesItem, PageIndicator>;
type ActivityFeedData = InfiniteData<ActivityPage, string>;

interface RefreshDiscoverActivitySourcesOptions {
    feedQueryKey: QueryKey;
    fetchFirstPage: (source: ActivitySource, signal: AbortSignal) => Promise<ActivityPage>;
    reconciliationKey?: string;
    sources: ActivitySource[];
}

function replaceActivitySourceFirstPage(
    previous: ActivityFeedData | undefined,
    source: ActivitySource,
    sourcePage: ActivityPage,
) {
    const firstPage = previous?.pages[0];
    if (!previous || !firstPage) return previous;

    const nextIndicators = parseJson<Record<string, PageIndicator>>(firstPage.nextIndicator?.id) ?? {};
    if (sourcePage.nextIndicator) nextIndicators[source] = sourcePage.nextIndicator;
    else delete nextIndicators[source];

    const data = firstPage.data
        .filter((item) => item.source !== source)
        .concat(sourcePage.data)
        .sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));

    return {
        pageParams: previous.pageParams.slice(0, 1),
        pages: [
            {
                ...firstPage,
                data,
                nextIndicator: Object.keys(nextIndicators).length
                    ? createNextIndicator(firstPage.indicator, JSON.stringify(nextIndicators))
                    : undefined,
            },
        ],
    } satisfies ActivityFeedData;
}

export function useRefreshDiscoverActivitySources({
    feedQueryKey,
    fetchFirstPage,
    reconciliationKey,
    sources,
}: RefreshDiscoverActivitySourcesOptions) {
    const queryClient = useQueryClient();
    const sourcesKey = sources.join('|');
    const refreshKey = `${reconciliationKey ?? 'anonymous'}|${sourcesKey}`;
    const [settledRefresh, setSettledRefresh] = useState<{
        key: string;
        sources: ActivitySource[];
    }>();
    const isSettled = settledRefresh?.key === refreshKey;

    useEffect(() => {
        if (!reconciliationKey) return;

        let active = true;
        const refreshSources = sourcesKey.split('|') as ActivitySource[];
        const refreshes = refreshSources.map((source) => {
            const queryKey = ['activities', 'discover-viewer', reconciliationKey, source];
            const promise = queryClient
                .fetchQuery({
                    queryKey,
                    meta: { viewerScoped: true },
                    retry: false,
                    queryFn: ({ signal }) => fetchFirstPage(source, signal),
                })
                .then((sourcePage) => {
                    queryClient.setQueryData<ActivityFeedData>(feedQueryKey, (previous) =>
                        replaceActivitySourceFirstPage(previous, source, sourcePage),
                    );
                    return source;
                })
                .catch(() => undefined);

            return { promise, queryKey };
        });

        void Promise.all(refreshes.map(({ promise }) => promise)).then((results) => {
            if (!active) return;
            setSettledRefresh({
                key: refreshKey,
                sources: results.filter((source): source is ActivitySource => source !== undefined),
            });
        });

        return () => {
            active = false;

            for (const { queryKey } of refreshes) {
                void queryClient.cancelQueries({ exact: true, queryKey });
            }
        };
    }, [feedQueryKey, fetchFirstPage, queryClient, reconciliationKey, refreshKey, sourcesKey]);

    return {
        isRefreshing: !!reconciliationKey && !isSettled,
        refreshedSources: isSettled ? settledRefresh.sources : [],
    };
}
