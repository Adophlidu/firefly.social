'use client';

import { ScrollListKey, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import { createIndicator, createPageable, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { useMemo } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { getFollowingTransactions } from '#/components/Transactions/getTransactions.js';
import { getTransactionsItemContent } from '#/components/Transactions/getTransactionsItemContent.js';
import { shuffleTransactions } from '#/components/Transactions/shuffleTransactions.js';
import { useAsyncStatusAll } from '#/hooks/useAsyncStatus.js';
import { useCurrentProfileIds } from '#/hooks/useCurrentProfile.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import type { TransactionsItem } from '#/providers/types/Firefly.js';
import { TradesFilterNamespace, useTradesTypeFilterStore } from '#/store/useTradesTypeFilterStore.js';
import { useTransactionsStateStore } from '#/store/useTransactionsStore.js';

export function FollowingTransactions() {
    const isLogin = useIsLoginFirefly();
    const profileIds = useCurrentProfileIds();
    const asyncStatusAll = useAsyncStatusAll();

    const { selectedChainId } = useTransactionsStateStore();
    const { selectedTypes } = useTradesTypeFilterStore(TradesFilterNamespace.Following);

    // Token (Swap) + Hyperliquid (Perps) only — Prediction has its own dedicated
    // /following/prediction tab. Selecting neither or both means "all".
    const sources = useMemo<Array<Source.Swap | Source.Perps>>(() => {
        const noneSelected = selectedTypes.length === 0;
        const result: Array<Source.Swap | Source.Perps> = [];
        if (noneSelected || selectedTypes.includes('token')) result.push(Source.Swap);
        if (noneSelected || selectedTypes.includes('hyperliquid')) result.push(Source.Perps);
        return result;
    }, [selectedTypes]);

    const queryResult = useMultiInfiniteQueryPageable<TransactionsItem, Pageable<TransactionsItem, PageIndicator>>(
        ['transactions', 'following', asyncStatusAll, selectedChainId, selectedTypes, profileIds],
        sources.map((source) => ({
            key: source,
            async queryFn({ pageParam }) {
                if (!isLogin) return createPageable([], createIndicator(undefined, pageParam));

                const result = await getFollowingTransactions(
                    source as TransactionsItem['source'],
                    pageParam,
                    selectedChainId || undefined,
                );

                return result;
            },
        })),
        (data) => {
            const feeds = data.pages.flatMap((page) => page.data);
            return feeds;
        },
        { formatter: shuffleTransactions, gcTime: 10 * 60 * 1000, staleTime: 10 * 60 * 1000 },
    );

    if (!profileIds.length) {
        return <NotLoginFallback source={Source.Prediction} />;
    }

    return (
        <ListInPage
            source={Source.Wallet}
            queryResult={queryResult}
            VirtualListProps={{
                listKey: `${ScrollListKey.Transactions}:following`,
                computeItemKey: (index, item) => `${item.id}-${index}`,
                itemContent: (index, item) =>
                    getTransactionsItemContent(item, index, `${ScrollListKey.Transactions}:following`),
            }}
            NoResultsFallbackProps={{
                className: 'mt-20',
            }}
        />
    );
}
