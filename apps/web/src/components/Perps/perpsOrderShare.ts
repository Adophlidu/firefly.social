import type { PerpsMutationSettled } from '@dimensiondev/iframe-bridge';

import { toRawPerpsMarketName } from '#/components/Perps/marketSelection.js';

export interface PerpsOrderShare {
    /** Raw Hyperliquid market name: `BTC`, or `xyz:TSLA`. */
    coin: string;
    side: 'long' | 'short';
}

/**
 * The trade worth offering to share after an order settles: one that filled and opened or added
 * to a position. A resting limit order has not traded yet, and a reducing order has nothing to
 * announce. Null for everything else.
 */
export function resolvePerpsOrderShare(settled: PerpsMutationSettled): PerpsOrderShare | null {
    if (settled.operation !== 'place-order' || settled.status !== 'success') return null;
    if (settled.orderOutcome !== 'filled' || !settled.opensPosition) return null;

    const order = settled.orderNotifications?.find((result) => result.side);
    const coin = order?.coin ?? settled.coin;
    if (!order?.side || !coin) return null;

    return { coin: toRawPerpsMarketName(coin), side: order.side === 'B' ? 'long' : 'short' };
}
