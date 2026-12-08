import { Source } from '@dimensiondev/enums';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { parseJson } from '@dimensiondev/utils/parseJson';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { polygon } from 'viem/chains';

import { isRenderableTransactionsItem } from '#/helpers/isRenderableTransactionsItem.js';
import { getSwapTimelineByAddress } from '#/providers/firefly/endpoint/getSwapTimelineByAddress.js';
import { getDiscoverPerpsFeed } from '#/providers/firefly/feed/getDiscoverPerpsFeed.js';
import { getDiscoverSwapsFeed } from '#/providers/firefly/feed/getDiscoverSwapsFeed.js';
import { getFollowingPerpsFeed } from '#/providers/firefly/feed/getFollowingPerpsFeed.js';
import { getFollowingSwapsFeed } from '#/providers/firefly/feed/getFollowingSwapsFeed.js';
import { getPerpsTimelineByAddress } from '#/providers/firefly/perps/getPerpsTimelineByAddress.js';
import type { BetsActivity, PerpsActivity, SwapActivity, TransactionsItem } from '#/providers/types/Firefly.js';

function createTransactionsFetcher(
    fetchSwaps: (
        indicator: PageIndicator,
        chainId?: number,
        signal?: AbortSignal,
    ) => Promise<Pageable<SwapActivity, PageIndicator>>,
    fetchBets: (indicator: PageIndicator, signal?: AbortSignal) => Promise<Pageable<BetsActivity, PageIndicator>>,
    fetchPerps: (indicator: PageIndicator, signal?: AbortSignal) => Promise<Pageable<PerpsActivity, PageIndicator>>,
) {
    return async function fetchTransactions(
        source: TransactionsItem['source'],
        pageParam?: string,
        chainId?: number,
        signal?: AbortSignal,
    ) {
        switch (source) {
            case Source.Swap: {
                const result = await fetchSwaps(createIndicator(undefined, pageParam ?? ''), chainId, signal);
                return {
                    ...result,
                    data: result.data.map((item) => ({
                        source,
                        data: item,
                        timestamp: Number(item.timestamp) * 1000,
                        id: item.hash,
                    })),
                };
            }
            case Source.Prediction: {
                if (chainId && chainId !== polygon.id) {
                    return createPageable([], createIndicator(undefined, pageParam));
                }

                const result = await fetchBets(createIndicator(undefined, pageParam ?? ''), signal);
                return {
                    ...result,
                    data: result.data.map((item) => ({
                        source,
                        data: item,
                        timestamp: Number(item.timestamp) * 1000,
                        id: item.rawData.slug,
                    })),
                };
            }
            case Source.Perps: {
                // Perps is Hyperliquid-only — there is no chainId concept, so the
                // selectedChainId filter that swap/prediction apply is intentionally ignored.
                const result = await fetchPerps(createIndicator(undefined, pageParam ?? ''), signal);
                return {
                    ...result,
                    data: result.data.map((item) => ({
                        source,
                        data: item,
                        timestamp: Number(item.event_at) * 1000,
                        id: item.tx_key,
                    })),
                };
            }
            default:
                safeUnreachable(source);
                return createPageable([], createIndicator(undefined, pageParam));
        }
    };
}

export const getFollowingTransactions = createTransactionsFetcher(
    (indicator, chainId, signal) => getFollowingSwapsFeed(chainId ? [chainId] : [], undefined, indicator, 30, signal),
    (indicator) => Promise.resolve(createPageable([] as BetsActivity[], createIndicator(indicator))),
    (indicator, signal) => getFollowingPerpsFeed(undefined, indicator, 30, signal),
);

export type DiscoverTransactionsSource = Source.Swap | Source.Perps;

const DISCOVER_TRANSACTIONS_PAGE_SIZE = 20;

const getDiscoverTransactionsBySource = createTransactionsFetcher(
    (indicator, _chainId, signal) => getDiscoverSwapsFeed(indicator, DISCOVER_TRANSACTIONS_PAGE_SIZE, signal),
    (indicator) => Promise.resolve(createPageable([] as BetsActivity[], createIndicator(indicator))),
    (indicator, signal) => getDiscoverPerpsFeed(indicator, DISCOVER_TRANSACTIONS_PAGE_SIZE, signal),
);

/**
 * One batch of the For you trades feed. Every source that still has data is asked for its next page
 * with its own cursor, and only this batch is sorted newest first: the list appends batches as they
 * are, so rows already on screen never move. A source that runs out drops off the next cursor, and
 * the feed ends once none is left.
 *
 * @param cursor '' for the first batch of `sources`, else the previous batch's `nextIndicator.id`
 */
export async function getDiscoverTransactions(
    sources: DiscoverTransactionsSource[],
    cursor: string,
    signal?: AbortSignal,
) {
    const cursors =
        (cursor ? parseJson<Partial<Record<DiscoverTransactionsSource, string>>>(cursor) : undefined) ??
        Object.fromEntries(sources.map((source) => [source, '']));
    // A failed source fails the batch: an expired cursor has to reach the caller, which restarts every source.
    const pages = await Promise.all(
        sources
            .filter((source) => cursors[source] !== undefined)
            .map(async (source) => ({
                source,
                page: await getDiscoverTransactionsBySource(source, cursors[source], undefined, signal),
            })),
    );

    const nextCursors: Partial<Record<DiscoverTransactionsSource, string>> = {};
    for (const { source, page } of pages) {
        if (page.nextIndicator) nextCursors[source] = page.nextIndicator.id;
    }

    const indicator = createIndicator(undefined, cursor);

    return createPageable<TransactionsItem>(
        pages
            .flatMap(({ page }) => page.data as TransactionsItem[])
            .filter(isRenderableTransactionsItem)
            .sort((a, b) => b.timestamp - a.timestamp),
        indicator,
        Object.keys(nextCursors).length ? createNextIndicator(indicator, JSON.stringify(nextCursors)) : undefined,
    );
}

export function getProfileTransactions(
    source: TransactionsItem['source'],
    address: string,
    addresses: string[],
    pageParam?: string,
    chainId?: number,
    signal?: AbortSignal,
) {
    const fetcher = createTransactionsFetcher(
        (indicator, chainId, fetchSignal) =>
            getSwapTimelineByAddress(addresses, chainId ? [chainId] : [], undefined, indicator, undefined, fetchSignal),
        () => Promise.resolve(createPageable([] as BetsActivity[], createIndicator(undefined))),
        (indicator, fetchSignal) => getPerpsTimelineByAddress(addresses, undefined, indicator, undefined, fetchSignal),
    );

    return fetcher(source, pageParam, chainId, signal);
}

export interface TokenTransactionsScope {
    tokenAddress: string;
    /** The Hyperliquid coin of the token's own market. */
    coin: string;
    /** People the viewer follows instead of one wallet. */
    following: boolean;
    /** The wallets whose swaps are listed; may be Solana addresses. */
    swapAddresses?: string[];
    /** The wallets whose perps trades are listed; Hyperliquid accounts are EVM addresses. */
    perpsAddresses?: string[];
}

/** One page of a token detail page's trades: swaps of the token, or perps trades of its market. */
export function getTokenTransactions(
    source: DiscoverTransactionsSource,
    scope: TokenTransactionsScope,
    pageParam?: string,
    chainId?: number,
    signal?: AbortSignal,
) {
    const { tokenAddress, coin, following, swapAddresses, perpsAddresses } = scope;
    const fetcher = createTransactionsFetcher(
        (indicator, chainId, fetchSignal) => {
            const chains = chainId ? [chainId] : [];
            if (following) return getFollowingSwapsFeed(chains, tokenAddress, indicator, undefined, fetchSignal);
            if (!swapAddresses?.length) {
                return Promise.resolve(createPageable([] as SwapActivity[], createIndicator(indicator)));
            }
            return getSwapTimelineByAddress(swapAddresses, chains, tokenAddress, indicator, undefined, fetchSignal);
        },
        (indicator) => Promise.resolve(createPageable([] as BetsActivity[], createIndicator(indicator))),
        (indicator, fetchSignal) => {
            if (following) return getFollowingPerpsFeed(coin, indicator, undefined, fetchSignal);
            if (!perpsAddresses?.length)
                return Promise.resolve(createPageable([] as PerpsActivity[], createIndicator(indicator)));
            return getPerpsTimelineByAddress(perpsAddresses, coin, indicator, undefined, fetchSignal);
        },
    );

    return fetcher(source, pageParam, chainId, signal);
}
