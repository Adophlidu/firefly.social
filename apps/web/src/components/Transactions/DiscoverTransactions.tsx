'use client';

import { AsyncStatus, ScrollListKey, Source } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { ListInPage } from '#/components/ListInPage.js';
import { type DiscoverTransactionsSource, getDiscoverTransactions } from '#/components/Transactions/getTransactions.js';
import { getTransactionsItemContent } from '#/components/Transactions/getTransactionsItemContent.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { fetchFeedPageWithCursorRecovery, selectPagesAfterRestart } from '#/helpers/feedCursorRecovery.js';
import { resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { withDeadline } from '#/helpers/withDeadline.js';
import { useFeedCursorRecovery } from '#/hooks/useFeedCursorRecovery.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { TradesFilterNamespace, useTradesTypeFilterStore } from '#/store/useTradesTypeFilterStore.js';

const LIST_CONTEXT = { footerText: <Trans>No more trades</Trans> };

function DiscoverTransactionsTimeline({ scope }: { scope: string }) {
    const { selectedTypes } = useTradesTypeFilterStore(TradesFilterNamespace.Discover);

    // Selecting neither or both types means "all".
    const sources = useMemo<DiscoverTransactionsSource[]>(() => {
        const noneSelected = selectedTypes.length === 0;
        const result: DiscoverTransactionsSource[] = [];
        if (noneSelected || selectedTypes.includes('token')) result.push(Source.Swap);
        if (noneSelected || selectedTypes.includes('hyperliquid')) result.push(Source.Perps);
        return result;
    }, [selectedTypes]);
    const queryKey = useMemo(() => ['transactions', 'discover', scope, ...sources], [scope, sources]);

    const queryResult = useInfiniteQuery({
        queryKey,
        queryFn: ({ pageParam, signal }) =>
            // Each attempt gets its own deadline: the recovery request is a fresh first-batch load.
            fetchFeedPageWithCursorRecovery(pageParam, async (cursor) => {
                const result = await withDeadline(
                    (deadlineSignal) => getDiscoverTransactions(sources, cursor, deadlineSignal),
                    HOME_PERSONALIZED_FEED_TIMEOUT_MS,
                    signal,
                );
                if (!result.done) throw new Error('The trades feed request timed out.');
                return result.value;
            }),
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        // Batches are appended as fetched; re-sorting across them would move rows already on screen.
        select: (data) => selectPagesAfterRestart(data.pages).flatMap((page) => page.data),
        meta: { viewerScoped: scope !== 'anonymous' },
        gcTime: 10 * 60 * 1000,
        staleTime: 10 * 60 * 1000,
    });
    useFeedCursorRecovery(queryKey, queryResult.dataUpdatedAt);

    const transactions = queryResult.data ?? [];
    const { fetchNextPage, hasNextPage, isFetching, isFetchNextPageError } = queryResult;

    // A batch can hold only swaps that are not renderable; keep going until something shows.
    useEffect(() => {
        if (transactions.length > 0 || !hasNextPage || isFetching || isFetchNextPageError) return;

        void fetchNextPage({ cancelRefetch: false });
    }, [fetchNextPage, hasNextPage, isFetchNextPageError, isFetching, transactions.length]);

    const listKey = `${ScrollListKey.Transactions}:discover:${scope}`;

    if (!queryResult.data && isFetching) return <FeedLoadingIndicator />;

    return (
        <ListInPage
            source={Source.Wallet}
            queryResult={{ ...queryResult, data: transactions, isError: false }}
            NoResultsFallbackProps={{ message: <Trans>No trades yet</Trans> }}
            VirtualListProps={{
                listKey,
                context: LIST_CONTEXT,
                computeItemKey: (index, item) => `${item.id}-${index}`,
                itemContent: (index, item) => getTransactionsItemContent(item, index, listKey),
            }}
        />
    );
}

export function DiscoverTransactions() {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const status = useFireflyProfileStore.use.status();
    const session = useFireflyProfileStore.use.currentProfileSession();

    // The feed is fetched in the browser only: both the session and the type filter live in client storage.
    if (!hydrated || status !== AsyncStatus.Idle) return <FeedLoadingIndicator />;

    return (
        <DiscoverTransactionsTimeline scope={session ? resolveFollowingQueryScope(session.profileId) : 'anonymous'} />
    );
}
