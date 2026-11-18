'use client';

import { t } from '@lingui/core/macro';
import type { InfiniteData, QueryKey } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { findLastIndex, omit } from 'lodash-es';
import { useEffect } from 'react';

import { enqueueInfoMessage } from '#/helpers/enqueueMessage.js';
import type { RestartedFeedPage } from '#/helpers/feedCursorRecovery.js';

/**
 * Completes an expired-cursor recovery for an infinite feed whose `queryFn` loads its pages through
 * `fetchFeedPageWithCursorRecovery`: once a restarted page lands in the cache, the cache is cut down
 * to that page, the window scrolls back to the top and the user is told the feed was refreshed.
 *
 * @param dataUpdatedAt the query's `dataUpdatedAt`, so the cache is checked after every fetch
 */
export function useFeedCursorRecovery(queryKey: QueryKey, dataUpdatedAt: number) {
    const queryClient = useQueryClient();

    useEffect(() => {
        const data = queryClient.getQueryData<InfiniteData<RestartedFeedPage<object>>>(queryKey);
        if (!data) return;
        const index = findLastIndex(data.pages, (page) => !!page.restarted);
        if (index === -1) return;

        // The restarted page was fetched without a cursor, so it takes the first page's param.
        queryClient.setQueryData<InfiniteData<object>>(queryKey, {
            pageParams: [data.pageParams[0], ...data.pageParams.slice(index + 1)],
            pages: data.pages.slice(index).map((page) => omit(page, 'restarted')),
        });
        window.scrollTo(0, 0);
        enqueueInfoMessage(t`Feed refreshed`);
    }, [dataUpdatedAt, queryClient, queryKey]);
}
