import { getPerpsDexes } from '@dimensiondev/perps/getPerpsDexes';
import type { PerpAssetContext } from '@dimensiondev/perps-core';
import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';

import {
    PERPS_MARKET_SNAPSHOT_CACHE_CONTROL,
    type PerpsMarketSnapshot,
} from '#/components/Perps/perpsMarketSnapshot.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';

const HYPERLIQUID_INFO_URL = 'https://api.hyperliquid.xyz/info';
const REQUEST_TIMEOUT_MS = 5_000;

// Direct HTTP to the public info API instead of perps-core's client: the route reads two
// public endpoints only, and explicit timeouts keep a slow upstream from holding the
// request open indefinitely.
async function postInfo<T>(body: Record<string, unknown>): Promise<T> {
    const response = await fetch(HYPERLIQUID_INFO_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Hyperliquid ${String(body.type)} failed with ${response.status}`);
    return (await response.json()) as T;
}

function isMetaEntry(value: unknown): value is PerpsMarketSnapshot['metas'][number] {
    return typeof value === 'object' && value !== null && Array.isArray((value as { universe?: unknown }).universe);
}

/**
 * Seeds the market page's first price and market list while the WebSocket connects
 * (see `usePerpsMarketData`). The answer is the same for every viewer, so repeats come
 * from the CDN; 10 s of freshness keeps the seed close enough to live for a perpetuals
 * price — the stream overwrites it within seconds anyway.
 */
export const GET = compose(withRequestErrorHandler(), async (_request: NextRequest) => {
    const metas = (await postInfo<unknown[]>({ type: 'allPerpMetas' })).filter(isMetaEntry);
    // One dex failing its contexts must not take down the snapshot for the others:
    // a coin without contexts keeps its skeleton until the stream delivers it.
    const settled = await Promise.allSettled(
        getPerpsDexes(metas).map(async (dex): Promise<PerpsMarketSnapshot['contexts'][number]> => {
            const [, assetContexts] = await postInfo<[unknown, unknown[]]>({
                type: 'metaAndAssetCtxs',
                ...(dex ? { dex } : {}),
            });
            return [dex, Array.isArray(assetContexts) ? (assetContexts as PerpAssetContext[]) : []];
        }),
    );
    const contexts = settled.flatMap((result): PerpsMarketSnapshot['contexts'] =>
        result.status === 'fulfilled' ? [result.value] : [],
    );
    const snapshot: PerpsMarketSnapshot = { metas, contexts };
    return createSuccessResponseJson(snapshot, {
        headers: { 'Cache-Control': PERPS_MARKET_SNAPSHOT_CACHE_CONTROL },
    });
});
