import BigNumber from 'bignumber.js';

import type { Ltp1PerpsPosition } from '#/helpers/takes/fireflyPosition.js';

/**
 * Structural slice of a dex account's `assetPositions` entry — the fields the
 * comment-position mapping needs. The real `PerpsAccountData['assetPositions']`
 * entries satisfy this shape, so perps queries feed in directly.
 */
export interface PerpsCommentAssetPosition {
    position: {
        coin: string;
        /** Signed size; `>= 0` is a long position. */
        szi: string;
        /** Notional value of the position (USD). */
        positionValue: string;
        leverage: {
            value: string | number;
        };
    };
}

/**
 * Base symbol of a raw Hyperliquid coin name — same expression as
 * `toPerpsCoinDisplayName` (components layer, not importable from here):
 * isolated pairs carry a `:` suffix, e.g. "kPEPE:USDC".
 */
function toBaseSymbol(coin: string): string {
    return coin.split(':').pop() ?? coin;
}

/**
 * Pick the author's open position in `coin` across all dex account queries —
 * the largest by `positionValue` when several dexes hold one (mirrors
 * `pickLargestPosition` for Polymarket). Returns null with no open position.
 */
export function pickPerpsPosition(
    assetPositions: PerpsCommentAssetPosition[],
    coin: string,
): PerpsCommentAssetPosition | null {
    let best: PerpsCommentAssetPosition | null = null;
    let bestValue = new BigNumber(-1);
    for (const assetPosition of assetPositions) {
        if (assetPosition.position.coin !== coin) continue;
        const value = new BigNumber(assetPosition.position.positionValue);
        if (!value.isFinite()) continue;
        if (!best || value.gt(bestValue)) {
            best = assetPosition;
            bestValue = value;
        }
    }

    return best;
}

/**
 * Map an open perps position onto the `firefly.position` snapshot attached to a
 * perps comment: `szi >= 0` is long, `leverage.value` is the multiplier, and
 * `positionValue` is the notional the badge later renders as the dollar value
 * at comment time.
 */
export function mapPerpsPositionToCommentPosition(assetPosition: PerpsCommentAssetPosition): Ltp1PerpsPosition {
    const { position } = assetPosition;
    const leverage = Number(position.leverage.value);
    return {
        schema: 1,
        kind: 'perps',
        coin: toBaseSymbol(position.coin),
        leverage: Number.isFinite(leverage) ? leverage : 0,
        side: new BigNumber(position.szi).gte(0) ? 'long' : 'short',
        usdValue: Number(position.positionValue) || 0,
    };
}
