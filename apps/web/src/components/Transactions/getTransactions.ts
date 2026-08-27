import { Source } from '@dimensiondev/enums';
import { createIndicator, createPageable, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { polygon } from 'viem/chains';

import { getFollowingSwapTimeline } from '#/providers/firefly/endpoint/getFollowingSwapTimeline.js';
import { getSwapTimelineByAddress } from '#/providers/firefly/endpoint/getSwapTimelineByAddress.js';
import { getFollowingPerpsTimeline } from '#/providers/firefly/perps/getFollowingPerpsTimeline.js';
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
    (indicator, chainId, signal) =>
        getFollowingSwapTimeline(chainId ? [chainId] : [], undefined, indicator, 30, signal),
    (indicator) => Promise.resolve(createPageable([] as BetsActivity[], createIndicator(indicator))),
    (indicator, signal) => getFollowingPerpsTimeline(undefined, indicator, 30, signal),
);

export function getProfileTransactions(
    source: TransactionsItem['source'],
    address: string,
    addresses: string[],
    pageParam?: string,
    chainId?: number,
) {
    const fetcher = createTransactionsFetcher(
        (indicator, chainId) => getSwapTimelineByAddress(addresses, chainId ? [chainId] : [], undefined, indicator),
        () => Promise.resolve(createPageable([] as BetsActivity[], createIndicator(undefined))),
        (indicator) => getPerpsTimelineByAddress(addresses, undefined, indicator),
    );

    return fetcher(source, pageParam, chainId);
}
