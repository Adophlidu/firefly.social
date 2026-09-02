'use client';

import { AsyncStatus, ScrollListKey, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { useEffect, useMemo } from 'react';

import { FollowingFeedSkeleton } from '#/components/FollowingFeedSkeleton.js';
import { ListInPage } from '#/components/ListInPage.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { getFollowingTransactions } from '#/components/Transactions/getTransactions.js';
import { getTransactionsItemContent } from '#/components/Transactions/getTransactionsItemContent.js';
import { shuffleTransactions } from '#/components/Transactions/shuffleTransactions.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { followingQueryKeys, resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { isRenderableTransactionsItem } from '#/helpers/isRenderableTransactionsItem.js';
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
            timeout: HOME_PERSONALIZED_FEED_TIMEOUT_MS,
            queryFn({ pageParam, signal }) {
                return getFollowingTransactions(
                    source as TransactionsItem['source'],
                    pageParam,
                    selectedChainId || undefined,
                    signal,
                );
            },
        })),
        (data) => {
            const feeds = data.pages.flatMap((page) => page.data).filter(isRenderableTransactionsItem);
            return feeds;
        },
        { formatter: shuffleTransactions, gcTime: 10 * 60 * 1000, staleTime: 10 * 60 * 1000 },
    );

    const { data: transactions, fetchNextPage, hasNextPage, isFetching, isFetchNextPageError } = queryResult;

    useEffect(() => {
        if (transactions.length > 0 || !hasNextPage || isFetching || isFetchNextPageError) return;

        void fetchNextPage({ cancelRefetch: false });
    }, [fetchNextPage, hasNextPage, isFetchNextPageError, isFetching, transactions.length]);

    return (
        <ListInPage
            source={Source.Wallet}
            queryResult={queryResult}
            VirtualListProps={{
                listKey: `${ScrollListKey.Transactions}:following:${scope}`,
                computeItemKey: (index, item) => `${item.id}-${index}`,
                itemContent: (index, item) =>
                    getTransactionsItemContent(item, index, `${ScrollListKey.Transactions}:following:${scope}`),
            }}
            NoResultsFallbackProps={{
                className: 'mt-20',
            }}
        />
    );
}

export function FollowingTransactions() {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const status = useFireflyProfileStore.use.status();
    const session = useFireflyProfileStore.use.currentProfileSession();

    if (!hydrated || status !== AsyncStatus.Idle) return <FollowingFeedSkeleton />;
    if (!session) return <NotLoginFallback source={Source.Prediction} />;

    return <FollowingTransactionsTimeline scope={resolveFollowingQueryScope(session.profileId)} />;
}
