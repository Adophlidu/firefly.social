'use client';

import { AsyncStatus, ScrollListKey, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useEffect, useMemo } from 'react';

import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { ListInPage } from '#/components/ListInPage.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { getFollowingTransactions } from '#/components/Transactions/getTransactions.js';
import { getTransactionsItemContent } from '#/components/Transactions/getTransactionsItemContent.js';
import { mergeSortedTransactionsPages } from '#/components/Transactions/mergeSortedTransactionsPages.js';
import { TRADES_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { followingQueryKeys, resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import type { TransactionsItem } from '#/providers/types/Firefly.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { TradesFilterNamespace, useTradesTypeFilterStore } from '#/store/useTradesTypeFilterStore.js';
import { useTransactionsStateStore } from '#/store/useTransactionsStore.js';

function FollowingTransactionsTimeline({ scope }: { scope: string }) {
    const { selectedChainId } = useTransactionsStateStore();
    const { selectedTypes } = useTradesTypeFilterStore(TradesFilterNamespace.Following);

    // Token (Swap) + Hyperliquid (Perps) only — Prediction has its own dedicated
    // /following/predictions tab. Selecting neither or both means "all".
    const sources = useMemo<Array<Source.Swap | Source.Perps>>(() => {
        const noneSelected = selectedTypes.length === 0;
        const result: Array<Source.Swap | Source.Perps> = [];
        if (noneSelected || selectedTypes.includes('token')) result.push(Source.Swap);
        if (noneSelected || selectedTypes.includes('hyperliquid')) result.push(Source.Perps);
        return result;
    }, [selectedTypes]);

    const queryResult = useMultiInfiniteQueryPageable<TransactionsItem, Pageable<TransactionsItem, PageIndicator>>(
        followingQueryKeys.transactions(scope, selectedChainId || undefined, selectedTypes),
        sources.map((source) => ({
            key: source,
            timeout: TRADES_FEED_TIMEOUT_MS,
            queryFn({ pageParam, signal }) {
                return getFollowingTransactions(
                    source as TransactionsItem['source'],
                    pageParam,
                    selectedChainId || undefined,
                    signal,
                );
            },
        })),
        (data) => mergeSortedTransactionsPages(data.pages),
        { gcTime: 10 * 60 * 1000, staleTime: 10 * 60 * 1000, throwOnAllFailed: true },
    );

    const { data: transactions, fetchNextPage, hasNextPage, isFetching, isFetchNextPageError } = queryResult;

    useEffect(() => {
        if (transactions.length > 0 || !hasNextPage || isFetching || isFetchNextPageError) return;

        void fetchNextPage({ cancelRefetch: false });
    }, [fetchNextPage, hasNextPage, isFetchNextPageError, isFetching, transactions.length]);

    return (
        <ListInPage
            source={Source.Wallet}
            queryResult={{ ...queryResult, isError: false }}
            NoResultsFallbackProps={{ message: <Trans>No trades from people you follow yet</Trans> }}
            VirtualListProps={{
                listKey: `${ScrollListKey.Transactions}:following:${scope}`,
                computeItemKey: (index, item) => `${item.id}-${index}`,
                itemContent: (index, item) =>
                    getTransactionsItemContent(item, index, `${ScrollListKey.Transactions}:following:${scope}`),
            }}
        />
    );
}

export function FollowingTransactions() {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const status = useFireflyProfileStore.use.status();
    const session = useFireflyProfileStore.use.currentProfileSession();

    if (!hydrated || status !== AsyncStatus.Idle) return <FeedLoadingIndicator />;
    if (!session) return <NotLoginFallback source={Source.Prediction} />;

    return <FollowingTransactionsTimeline scope={resolveFollowingQueryScope(session.profileId)} />;
}
