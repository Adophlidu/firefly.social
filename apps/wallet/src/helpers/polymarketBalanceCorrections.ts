import type { PolymarketProfileBalance } from '#/providers/types/Firefly.js';

/**
 * FW-8145: after a market sell the on-chain cash balance (RPC) reflects the
 * proceeds immediately, but the position value (data-api indexer) still counts
 * the sold position for seconds+, so `balance = cash + position` spikes. We
 * carry "sold value" corrections inside the ['polymarket-balance'] query data
 * and reconcile them away once the indexer catches up.
 */

/** After this long a correction is dropped in favor of the server value. */
const CORRECTION_TTL_MS = 120_000;
/** Clear once the raw position dropped by half the sold value — absorbs price drift on other positions. */
const CLEAR_THRESHOLD_RATIO = 0.5;

export interface SoldValueCorrection {
    /** Value (USD) of the sold shares at their pre-sell price. */
    valueUsd: number;
    /** Raw position balance at sell time; null when seeded from an empty cache — latched from the first raw fetch, which still lags the indexer. */
    baselinePositionBalance: number | null;
    createdAt: number;
}

export type PolymarketBalanceCacheData = PolymarketProfileBalance & { corrections?: SoldValueCorrection[] };

export function getPolymarketProfileBalanceQueryKey(proxyAddress: string) {
    return ['polymarket-balance', proxyAddress.toLocaleLowerCase()] as const;
}

/** Raw position balance behind already-adjusted display data. */
function unadjustedPositionBalance(data: PolymarketBalanceCacheData): number {
    return data.position_balance + (data.corrections ?? []).reduce((sum, c) => sum + c.valueUsd, 0);
}

/** Sell-time updater: proceeds → cash, sold value − position, latch a correction. Creates a zero seed when the cache is empty (deep-link sell). */
export function applyMarketSellToBalanceData(
    old: PolymarketBalanceCacheData | undefined,
    params: { wallet: string; proceedsUsd: number; soldValueUsd: number },
    now: number = Date.now(),
): PolymarketBalanceCacheData {
    const base: PolymarketProfileBalance = old ?? {
        wallet: params.wallet,
        balance: 0,
        cash_balance: 0,
        position_balance: 0,
    };
    // Latch the baseline from the un-adjusted position so a fast indexer can't
    // deadlock the clear; an empty cache has none until the first raw fetch.
    const baseline = old === undefined ? null : unadjustedPositionBalance(base);
    const cashBalance = Math.max(0, base.cash_balance + params.proceedsUsd);
    // base.position_balance already carries prior corrections' subtraction.
    const positionBalance = Math.max(0, base.position_balance - params.soldValueUsd);
    return {
        ...base,
        cash_balance: cashBalance,
        position_balance: positionBalance,
        balance: cashBalance + positionBalance,
        corrections:
            params.soldValueUsd > 0
                ? [
                      ...(old?.corrections ?? []),
                      { valueUsd: params.soldValueUsd, baselinePositionBalance: baseline, createdAt: now },
                  ]
                : (old?.corrections ?? []),
    };
}

/**
 * Drop corrections the indexer has caught up with: raw position hit 0 (full
 * liquidation), fell ≥ half the sold value below the baseline, or aged past the
 * TTL. A null baseline (deep-link seed) latches from this response — baseline 0
 * could never satisfy the threshold and would under-count for the whole TTL.
 */
export function reconcileBalanceCorrections(
    rawResp: PolymarketProfileBalance,
    corrections: SoldValueCorrection[] | undefined,
    now: number,
): SoldValueCorrection[] {
    return (corrections ?? []).flatMap((c) => {
        if (rawResp.position_balance === 0) return [];
        if (c.baselinePositionBalance === null) {
            return [{ ...c, baselinePositionBalance: rawResp.position_balance }];
        }
        if (rawResp.position_balance <= c.baselinePositionBalance - CLEAR_THRESHOLD_RATIO * c.valueUsd) return [];
        if (now - c.createdAt > CORRECTION_TTL_MS) return [];
        return [c];
    });
}

/** Display projection derived from the raw response — idempotent by construction. */
export function applyCorrectionsToResponse(
    rawResp: PolymarketProfileBalance,
    corrections: SoldValueCorrection[] | undefined,
): PolymarketProfileBalance {
    const soldValue = (corrections ?? []).reduce((sum, c) => sum + c.valueUsd, 0);
    if (soldValue <= 0) return rawResp;
    const positionBalance = Math.max(0, rawResp.position_balance - soldValue);
    return { ...rawResp, position_balance: positionBalance, balance: rawResp.cash_balance + positionBalance };
}
