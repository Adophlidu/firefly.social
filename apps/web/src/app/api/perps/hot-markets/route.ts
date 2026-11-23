import { getPerpsDexes } from '@dimensiondev/perps/getPerpsDexes';
import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';

import { PERPS_HOT_MARKETS_CACHE_CONTROL } from '#/components/Perps/perpsHotMarketsQuery.js';
import {
    computePerpsTradeSurge,
    PERPS_TRADE_SURGE_WINDOW_MS,
    type PerpsHotMarketStats,
    type PerpsTradeCandle,
    pickPerpsSurgeCandidates,
    selectPerpsHotMarkets,
} from '#/helpers/perps/selectPerpsHotMarkets.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { postHyperliquidInfo } from '#/services/postHyperliquidInfo.js';

interface Meta {
    universe: Array<{ name: string; isDelisted?: boolean }>;
}

interface AssetContext {
    markPx?: string;
    prevDayPx?: string;
    dayNtlVlm?: string;
    funding?: string;
}

function toStats([meta, contexts]: [Meta, AssetContext[]]): PerpsHotMarketStats[] {
    return meta.universe.flatMap(({ name, isDelisted }, index) => {
        const context = contexts[index];
        if (isDelisted || !context) return [];
        const mark = Number(context.markPx);
        const previous = Number(context.prevDayPx);
        return [
            {
                coin: name,
                volume: Number(context.dayNtlVlm),
                changeRatio: previous > 0 ? (mark - previous) / previous : Number.NaN,
                funding: Number(context.funding),
            },
        ];
    });
}

/**
 * The markets the trading page's hot strip shows, with the reason each one is there.
 * Built from the 24h numbers of every market plus the trade counts of the few markets
 * that could be surging; a failed candle request only costs that market its surge tag.
 */
export const GET = compose(withRequestErrorHandler(), async (_request: NextRequest) => {
    const metas = await postHyperliquidInfo<Meta[]>({ type: 'allPerpMetas' });
    const settledDexes = await Promise.allSettled(
        getPerpsDexes(metas).map((dex) =>
            postHyperliquidInfo<[Meta, AssetContext[]]>({ type: 'metaAndAssetCtxs', ...(dex ? { dex } : {}) }),
        ),
    );
    const stats = settledDexes.flatMap((result) => (result.status === 'fulfilled' ? toStats(result.value) : []));
    if (!stats.length) throw new Error('Hyperliquid returned no market contexts');

    const now = Date.now();
    const candidates = pickPerpsSurgeCandidates(stats);
    const settledCandles = await Promise.allSettled(
        candidates.map((coin) =>
            postHyperliquidInfo<PerpsTradeCandle[]>({
                type: 'candleSnapshot',
                req: { coin, interval: '15m', startTime: now - PERPS_TRADE_SURGE_WINDOW_MS },
            }),
        ),
    );
    const surgeByCoin = new Map<string, number>();
    settledCandles.forEach((result, index) => {
        if (result.status !== 'fulfilled' || !Array.isArray(result.value)) return;
        const surge = computePerpsTradeSurge(result.value, now);
        if (surge !== undefined) surgeByCoin.set(candidates[index], surge);
    });

    return createSuccessResponseJson(selectPerpsHotMarkets(stats, surgeByCoin), {
        headers: { 'Cache-Control': PERPS_HOT_MARKETS_CACHE_CONTROL },
    });
});
