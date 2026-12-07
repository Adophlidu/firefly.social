'use client';

import { ScrollListKey, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import { FeedSkeleton } from '@dimensiondev/ui/FeedSkeleton';
import type { NoResultsFallbackSize } from '@dimensiondev/ui/NoResultsFallback';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { getAddressType } from '@dimensiondev/web3/utils/getAddressType';
import { Trans } from '@lingui/react/macro';
import { useEffect, useMemo, useRef } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { useWalletMixAddresses } from '#/components/Profile/useWalletMixAddresses.js';
import { getProfileTransactions } from '#/components/Transactions/getTransactions.js';
import { getTransactionsItemContent } from '#/components/Transactions/getTransactionsItemContent.js';
import { STALE_TIMES } from '#/constants/query.js';
import { isRenderableTransactionsItem } from '#/helpers/isRenderableTransactionsItem.js';
import type { TransactionsItem } from '#/providers/types/Firefly.js';
import { TradesFilterNamespace, useTradesTypeFilterStore } from '#/store/useTradesTypeFilterStore.js';
import { useTransactionsStateStore } from '#/store/useTransactionsStore.js';

const PROFILE_TRANSACTIONS_SOURCE_TIMEOUT_MS = 20_000;
/**
 * Cap empty-page auto-advances: Hyperliquid fallback emits expanding windows across
 * three years, so an unbounded loop fires 8+ sequential requests on every empty wallet.
 */
const MAX_EMPTY_AUTO_FETCHES = 2;

interface ProfileTransactionsProps {
    address: string;
    /** The empty state's size; the Firefly profile tabs use 'md' throughout. */
    fallbackSize?: NoResultsFallbackSize;
    /** Pin the list to these sources instead of following the profile trades type filter. */
    sources?: Array<Source.Swap | Source.Perps>;
}

export function ProfileTransactions({ address, fallbackSize, sources: pinnedSources }: ProfileTransactionsProps) {
    const { selectedChainId } = useTransactionsStateStore(getAddressType(address));
    const { selectedTypes } = useTradesTypeFilterStore(TradesFilterNamespace.Profile);
    const addresses = useWalletMixAddresses(address);

    const sources = useMemo<Array<Source.Swap | Source.Perps>>(() => {
        if (pinnedSources) return pinnedSources;
        // Multi-select type filter: selecting neither or both means "all".
        const noneSelected = selectedTypes.length === 0;
        const result: Array<Source.Swap | Source.Perps> = [];
        if (noneSelected || selectedTypes.includes('token')) result.push(Source.Swap);
        if (noneSelected || selectedTypes.includes('hyperliquid')) result.push(Source.Perps);
        return result;
    }, [pinnedSources, selectedTypes]);

    const queryResult = useMultiInfiniteQueryPageable<TransactionsItem, Pageable<TransactionsItem, PageIndicator>>(
        ['profile', 'transactions', address.toLowerCase(), selectedChainId, sources],
        sources.map((source) => ({
            key: source,
            timeout: PROFILE_TRANSACTIONS_SOURCE_TIMEOUT_MS,
            async queryFn({ pageParam, signal }) {
                const result = await getProfileTransactions(
                    source,
                    address,
                    addresses,
                    pageParam,
                    selectedChainId || undefined,
                    signal,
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
        {
            staleTime: STALE_TIMES.MINUTE_1,
        },
    );

    const {
        data: transactions,
        dataUpdatedAt,
        fetchNextPage,
        hasNextPage,
        isFetching,
        isFetchNextPageError,
    } = queryResult;
    const autoFetchKey = `${address.toLowerCase()}:${selectedChainId ?? ''}:${sources.join(',')}`;
    const autoFetchRef = useRef({ key: autoFetchKey, count: 0 });
    if (autoFetchRef.current.key !== autoFetchKey) {
        autoFetchRef.current = { key: autoFetchKey, count: 0 };
    }

    useEffect(() => {
        if (
            transactions.length > 0 ||
            !hasNextPage ||
            isFetching ||
            isFetchNextPageError ||
            autoFetchRef.current.count >= MAX_EMPTY_AUTO_FETCHES
        ) {
            return;
        }

        autoFetchRef.current.count += 1;
        void fetchNextPage({ cancelRefetch: false });
    }, [
        autoFetchKey,
        dataUpdatedAt,
        fetchNextPage,
        hasNextPage,
        isFetchNextPageError,
        isFetching,
        transactions.length,
    ]);

    return (
        <ListInPage
            source={Source.Wallet}
            queryResult={queryResult}
            loadingFallback={<FeedSkeleton />}
            VirtualListProps={{
                listKey: `${ScrollListKey.Transactions}:${address}`,
                computeItemKey: (index, item) => `${item.id}-${index}`,
                itemContent: (index, item) => getTransactionsItemContent(item, index, ScrollListKey.Profile),
            }}
            NoResultsFallbackProps={{
                size: fallbackSize,
                message: <Trans>No trades yet</Trans>,
            }}
        />
    );
}
