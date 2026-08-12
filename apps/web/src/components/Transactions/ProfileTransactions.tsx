'use client';

import { ScrollListKey, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { getAddressType } from '@dimensiondev/web3/utils';
import { useMemo } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { useWalletMixAddresses } from '#/components/Profile/useWalletMixAddresses.js';
import { getProfileTransactions } from '#/components/Transactions/getTransactions.js';
import { getTransactionsItemContent } from '#/components/Transactions/getTransactionsItemContent.js';
import type { TransactionsItem } from '#/providers/types/Firefly.js';
import { TradesFilterNamespace, useTradesTypeFilterStore } from '#/store/useTradesTypeFilterStore.js';
import { useTransactionsStateStore } from '#/store/useTransactionsStore.js';

interface ProfileTransactionsProps {
    address: string;
}

export function ProfileTransactions({ address }: ProfileTransactionsProps) {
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
            return data.pages.flatMap((page) => page.data).sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));
        },
    );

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
                className: 'mt-20',
            }}
        />
    );
}
