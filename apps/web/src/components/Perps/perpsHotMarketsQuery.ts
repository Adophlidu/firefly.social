import type { PerpsHotMarket } from '#/helpers/perps/selectPerpsHotMarkets.js';

/**
 * The hot list is the same for every viewer and costs a few dozen Hyperliquid requests to
 * build, so the CDN serves repeats (see `api/perps/hot-markets`). Two minutes is fresh
 * enough for a list ranked on hourly and daily numbers.
 */
export const PERPS_HOT_MARKETS_CACHE_CONTROL = 'public, s-maxage=120, stale-while-revalidate=600';

export const PERPS_HOT_MARKETS_REFRESH_MS = 2 * 60 * 1000;

interface HotMarketsResponse {
    success: boolean;
    data: PerpsHotMarket[];
}

export async function fetchPerpsHotMarkets(): Promise<PerpsHotMarket[]> {
    const response = await fetch('/api/perps/hot-markets');
    if (!response.ok) throw new Error(`Perps hot markets failed with ${response.status}`);
    const payload = (await response.json()) as HotMarketsResponse;
    if (!payload.success) throw new Error('Perps hot markets failed');
    return payload.data;
}
