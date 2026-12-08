'use client';

import { ScrollListKey, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';

import { ListInPage, type ListInPageProps } from '#/components/ListInPage.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { PerpsActivityItem } from '#/components/Perps/PerpsActivityItem.js';
import { SwapActivityItem } from '#/components/Swap/SwapActivityItem.js';
import {
    type DiscoverTransactionsSource,
    getTokenTransactions,
    type TokenTransactionsScope,
} from '#/components/Transactions/getTransactions.js';
import { mergeSortedTransactionsPages } from '#/components/Transactions/mergeSortedTransactionsPages.js';
import { TRADES_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { STALE_TIMES } from '#/constants/query.js';
import { resolveRenderableSwapActivityPresentation } from '#/helpers/resolveSwapActivityPresentation.js';
import { useCurrentProfileIds } from '#/hooks/useCurrentProfile.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import type { SwapActivity, TransactionsItem } from '#/providers/types/Firefly.js';
import { TradesFilterNamespace, useTradesTypeFilterStore } from '#/store/useTradesTypeFilterStore.js';

/**
 * Cap empty-page auto-advances: the Hyperliquid fallback emits expanding windows across three
 * years, and most of them hold no trade of this one coin.
 */
const MAX_EMPTY_AUTO_FETCHES = 2;

export interface TokenTransactionsProps extends TokenTransactionsScope {
    chainId?: number;
    NoResultsFallbackProps?: ListInPageProps['NoResultsFallbackProps'];
    /** The swaps on screen, for the chart's trade markers; perps trades are not part of them. */
    onSwapActivitiesUpdate?: (data: SwapActivity[]) => void;
}

function getItemContent(item: TransactionsItem, listKey: string, chainId: number | undefined, tokenAddress: string) {
    if (item.source === Source.Perps) return <PerpsActivityItem activity={item.data} listKey={listKey} />;
    if (item.source !== Source.Swap) return null;
    if (chainId === undefined) return <SwapActivityItem activity={item.data} />;
    return <SwapActivityItem activity={item.data} surface="token" tokenChainId={chainId} tokenAddress={tokenAddress} />;
}

/**
 * The trades list of a token that has its own Hyperliquid market: swaps of the token mixed with
 * perps trades of that market, merged the way the home Following trades feed merges them.
 */
function TokenTransactionsTimeline({
    chainId,
    tokenAddress,
    coin,
    following,
    swapAddresses,
    perpsAddresses,
    NoResultsFallbackProps,
    onSwapActivitiesUpdate,
}: TokenTransactionsProps) {
    const profileIds = useCurrentProfileIds();
    const { selectedTypes } = useTradesTypeFilterStore(TradesFilterNamespace.Token);

    // Selecting neither or both types means "all". A wallet list skips the source it has no address for.
    const sources = useMemo<DiscoverTransactionsSource[]>(() => {
        const noneSelected = selectedTypes.length === 0;
        const result: DiscoverTransactionsSource[] = [];
        if ((noneSelected || selectedTypes.includes('token')) && (following || swapAddresses?.length))
            result.push(Source.Swap);
        if ((noneSelected || selectedTypes.includes('hyperliquid')) && (following || perpsAddresses?.length)) {
            result.push(Source.Perps);
        }
        return result;
    }, [following, perpsAddresses, selectedTypes, swapAddresses]);

    const isRenderable = useCallback(
        (item: TransactionsItem) =>
            item.source !== Source.Swap ||
            resolveRenderableSwapActivityPresentation(
                item.data,
                chainId === undefined ? undefined : { surface: 'token', chainId, tokenAddress },
            ) !== null,
        [chainId, tokenAddress],
    );

    const scopeKey = following ? ['following', profileIds] : ['wallet', swapAddresses, perpsAddresses];
    const queryResult = useMultiInfiniteQueryPageable<TransactionsItem, Pageable<TransactionsItem, PageIndicator>>(
        ['token', 'transactions', chainId, tokenAddress, coin, ...scopeKey, sources],
        sources.map((source) => ({
            key: source,
            timeout: TRADES_FEED_TIMEOUT_MS,
            queryFn: ({ pageParam, signal }) =>
                getTokenTransactions(
                    source,
                    { tokenAddress, coin, following, swapAddresses, perpsAddresses },
                    pageParam,
                    chainId,
                    signal,
                ) as Promise<Pageable<TransactionsItem, PageIndicator>>,
        })),
        (data) => mergeSortedTransactionsPages(data.pages, isRenderable),
        { staleTime: STALE_TIMES.MINUTE_1 },
    );

    const {
        data: transactions,
        dataUpdatedAt,
        fetchNextPage,
        hasNextPage,
        isFetching,
        isFetchNextPageError,
    } = queryResult;

    const autoFetchKey = JSON.stringify([chainId, tokenAddress, scopeKey, sources]);
    const autoFetchRef = useRef({ key: autoFetchKey, count: 0 });
    if (autoFetchRef.current.key !== autoFetchKey) autoFetchRef.current = { key: autoFetchKey, count: 0 };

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

    const swapActivities = useMemo(
        () => transactions.flatMap((item) => (item.source === Source.Swap ? [item.data] : [])),
        [transactions],
    );
    useLayoutEffect(() => {
        onSwapActivitiesUpdate?.(swapActivities);
        return () => {
            onSwapActivitiesUpdate?.([]);
        };
    }, [onSwapActivitiesUpdate, swapActivities]);

    const listKey = `${ScrollListKey.Transactions}:token:${chainId}-${tokenAddress}:${
        following ? 'following' : `${swapAddresses?.join()}-${perpsAddresses?.join()}`
    }`;

    return (
        <ListInPage
            source={Source.Wallet}
            queryResult={queryResult}
            NoResultsFallbackProps={NoResultsFallbackProps}
            VirtualListProps={{
                listKey,
                computeItemKey: (index, item) => `${item.id}-${index}`,
                itemContent: (index, item) => getItemContent(item, listKey, chainId, tokenAddress),
            }}
        />
    );
}

export function TokenTransactions(props: TokenTransactionsProps) {
    const isLogin = useIsLoginFirefly();

    if (props.following && !isLogin) return <NotLoginFallback source={Source.Swap} />;

    return <TokenTransactionsTimeline {...props} />;
}
