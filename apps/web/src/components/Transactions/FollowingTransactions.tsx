'use client';

import { ScrollListKey, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import { createIndicator, createPageable, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';

import { ListInPage } from '#/components/ListInPage.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { getFollowingTransactions } from '#/components/Transactions/getTransactions.js';
import { getTransactionsItemContent } from '#/components/Transactions/getTransactionsItemContent.js';
import { shuffleTransactions } from '#/components/Transactions/shuffleTransactions.js';
import { useAsyncStatusAll } from '#/hooks/useAsyncStatus.js';
import { useCurrentProfileIds } from '#/hooks/useCurrentProfile.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import type { TransactionsItem } from '#/providers/types/Firefly.js';
import { useTransactionsStateStore } from '#/store/useTransactionsStore.js';

const availableSources = [Source.Swap, Source.Prediction, Source.Perps] as const;

export function FollowingTransactions() {
    const isLogin = useIsLoginFirefly();
    const profileIds = useCurrentProfileIds();
    const asyncStatusAll = useAsyncStatusAll();

    const { selectedChainId } = useTransactionsStateStore();

    const queryResult = useMultiInfiniteQueryPageable<TransactionsItem, Pageable<TransactionsItem, PageIndicator>>(
        ['transactions', 'following', asyncStatusAll, selectedChainId, profileIds],
        availableSources.map((source) => ({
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
