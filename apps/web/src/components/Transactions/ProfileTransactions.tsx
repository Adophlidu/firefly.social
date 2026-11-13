'use client';

import { ScrollListKey, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import type { NoResultsFallbackSize } from '@dimensiondev/ui/NoResultsFallback';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { getAddressType } from '@dimensiondev/web3/utils/getAddressType';
import { Trans } from '@lingui/react/macro';
import { useEffect, useMemo } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { useWalletMixAddresses } from '#/components/Profile/useWalletMixAddresses.js';
import { getProfileTransactions } from '#/components/Transactions/getTransactions.js';
import { getTransactionsItemContent } from '#/components/Transactions/getTransactionsItemContent.js';
import { isRenderableTransactionsItem } from '#/helpers/isRenderableTransactionsItem.js';
import type { TransactionsItem } from '#/providers/types/Firefly.js';
import { TradesFilterNamespace, useTradesTypeFilterStore } from '#/store/useTradesTypeFilterStore.js';
import { useTransactionsStateStore } from '#/store/useTransactionsStore.js';

interface ProfileTransactionsProps {
    address: string;
    /** The empty state's size; the Firefly profile tabs use 'md' throughout. */
    fallbackSize?: NoResultsFallbackSize;
}

export function ProfileTransactions({ address, fallbackSize }: ProfileTransactionsProps) {
    const { selectedChainId } = useTransactionsStateStore(getAddressType(address));
    const { selectedTypes } = useTradesTypeFilterStore(TradesFilterNamespace.Profile);
    const addresses = useWalletMixAddresses(address);

    const sources = useMemo<Array<Source.Swap | Source.Perps>>(() => {
        // Multi-select type filter: selecting neither or both means "all".
        const noneSelected = selectedTypes.length === 0;
        const result: Array<Source.Swap | Source.Perps> = [];
        if (noneSelected || selectedTypes.includes('token')) result.push(Source.Swap);
        if (noneSelected || selectedTypes.includes('hyperliquid')) result.push(Source.Perps);
        return result;
    }, [selectedTypes]);

    const queryResult = useMultiInfiniteQueryPageable<TransactionsItem, Pageable<TransactionsItem, PageIndicator>>(
        ['profile', 'transactions', address.toLowerCase(), selectedChainId, selectedTypes],
        sources.map((source) => ({
            key: source,
            async queryFn({ pageParam }) {
                const result = await getProfileTransactions(
                    source,
                    address,
                    addresses,
                    pageParam,
                    selectedChainId || undefined,
                );

                return result;
            },
        })),
        (data) => {
            return data.pages
                .flatMap((page) => page.data)
                .filter(isRenderableTransactionsItem)
                .sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));
        },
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
                listKey: `${ScrollListKey.Transactions}:${address}`,
                computeItemKey: (index, item) => `${item.id}-${index}`,
                itemContent: (index, item) => getTransactionsItemContent(item, index, ScrollListKey.Profile),
            }}
            NoResultsFallbackProps={{
                size: fallbackSize,
                message: <Trans>No trades yet</Trans>,
                description: (
                    <Trans>Token swaps and Hyperliquid perps trades from this wallet will show up here.</Trans>
                ),
            }}
        />
    );
}
