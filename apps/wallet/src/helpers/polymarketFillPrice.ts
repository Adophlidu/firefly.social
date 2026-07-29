import { BigNumber } from 'bignumber.js';

/**
 * Real average fill price of an executed Polymarket market order:
 * USDC spent (takingAmount) ÷ shares filled (makingAmount).
 *
 * This is the true executed price from the order response, preferred over the
 * order-book `bestAsk` snapshot which may be `undefined` when the price feed
 * isn't loaded at fill time (leaving an optimistic position stuck at "0¢").
 *
 * Returns undefined when the response lacks usable amounts, so callers can fall
 * back to the order-book best ask.
 */
export function computePolymarketAvgFillPrice(
    takingAmount?: string | number,
    makingAmount?: string | number,
): number | undefined {
    const taking = BigNumber(takingAmount ?? 0);
    const making = BigNumber(makingAmount ?? 0);
    if (!taking.isFinite() || !making.isFinite() || taking.lte(0) || making.lte(0)) return undefined;
    const price = taking.div(making);
    if (!price.isFinite() || price.lte(0) || price.gte(1)) return undefined; // a share price is in (0, 1)
    return price.toNumber();
}
