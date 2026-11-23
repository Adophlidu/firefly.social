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
import { postHyperliquidInfo } from '#/services/postHyperliquidInfo.js';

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
    const metas = (await postHyperliquidInfo<unknown[]>({ type: 'allPerpMetas' })).filter(isMetaEntry);
    // One dex failing its contexts must not take down the snapshot for the others:
    // a coin without contexts keeps its skeleton until the stream delivers it.
    const settled = await Promise.allSettled(
        getPerpsDexes(metas).map(async (dex): Promise<PerpsMarketSnapshot['contexts'][number]> => {
            const [, assetContexts] = await postHyperliquidInfo<[unknown, unknown[]]>({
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
