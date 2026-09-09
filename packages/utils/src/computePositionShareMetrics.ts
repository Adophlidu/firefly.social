import { BigNumber } from 'bignumber.js';

export type PolymarketSharePositionStatus = 'active' | 'won' | 'lost';

/**
 * The position fields the share card needs. Declared structurally so apps/web's
 * `PredictionPositionDataForUI` and apps/wallet's `PolymarketPosition` both satisfy it without this
 * package knowing either model.
 */
export interface PolymarketPositionShareInput {
    is_closed: boolean;
    /** Shares bought over the position's lifetime; falls back to `shares` when the backend omits it. */
    total_buy?: number;
    shares: number;
    avg_price: number;
    pnl: number;
    /** The server's unrealized return, as a fraction (0.2 = +20%). */
    pnl_rate: number;
}

export interface PositionShareMetrics {
    status: PolymarketSharePositionStatus;
    /** Return relative to cost, as a percentage. */
    pnlRate: number;
    totalCost: number;
    avgPrice: number;
    currentPnl: number;
}

/**
 * Derives the share-card PnL metrics from an authoritative position. A closed position's rate is the
 * realized `pnl / totalTrade` (clamped at −100%, a full loss); an open position's is the server's
 * unrealized `pnl_rate`. Single source of truth for apps/web's position-cell share and timeline
 * override (FW-7848) and apps/wallet's bridge payload, so both surfaces show the same numbers.
 *
 * The cost math runs through BigNumber (apps/wallet's precision) so `avg_price × shares` does not
 * pick up a float tail.
 */
export function computePositionShareMetrics(position: PolymarketPositionShareInput): PositionShareMetrics {
    if (position.is_closed) {
        const totalBought = position.total_buy || position.shares;
        const totalTrade = BigNumber(position.avg_price).times(totalBought);
        const pnlRate =
            Math.max(-1, totalTrade.gt(0) ? BigNumber(position.pnl).div(totalTrade).toNumber() : position.pnl_rate) *
            100;
        return {
            status: position.pnl > 0 ? 'won' : 'lost',
            pnlRate,
            totalCost: totalTrade.toNumber(),
            avgPrice: position.avg_price,
            currentPnl: position.pnl,
        };
    }

    return {
        status: 'active',
        pnlRate: position.pnl_rate * 100,
        totalCost: BigNumber(position.avg_price).times(position.shares).toNumber(),
        avgPrice: position.avg_price,
        currentPnl: position.pnl,
    };
}
