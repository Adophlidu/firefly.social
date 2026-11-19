import type { PerpAssetContext } from '@dimensiondev/perps-core';
import type { PerpsMarketsData } from '@dimensiondev/perps-react';

/**
 * Every viewer of a perpetuals market needs the same snapshot to seed the first price while
 * the live stream connects, so the CDN serves repeats (see `api/perps/market-snapshot`).
 */
export const PERPS_MARKET_SNAPSHOT_CACHE_CONTROL = 'public, s-maxage=10, stale-while-revalidate=30';

export interface PerpsMarketSnapshot {
    /** `allPerpMetas` response: one entry per dex, the exact shape the `['perps', 'markets']` query stores. */
    metas: PerpsMarketsData;
    /** Asset contexts per dex, labelled the way `resolveCoinStatic` labels coins (coin-name prefix, `''` for the main dex). */
    contexts: Array<[dex: string, contexts: PerpAssetContext[]]>;
}

interface SnapshotResponse {
    success: boolean;
    data: PerpsMarketSnapshot;
}

export async function fetchPerpsMarketSnapshot(): Promise<PerpsMarketSnapshot> {
    const response = await fetch('/api/perps/market-snapshot');
    if (!response.ok) throw new Error(`Perps market snapshot failed with ${response.status}`);
    const payload = (await response.json()) as SnapshotResponse;
    if (!payload.success) throw new Error('Perps market snapshot failed');
    return payload.data;
}
