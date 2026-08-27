import { BigNumber } from 'bignumber.js';

import { normalizeBetInput } from '#/helpers/normalizeBetInput.js';

/** Matches Polymarket Android fee display precision. */
const FEE_USD_DECIMALS = 5;
/** Market buy: shares = input / avgPrice with HALF_FLOOR at 18 dp. */
const MARKET_SHARES_DECIMALS = 18;

/**
 * Parse taker fee rate from Gamma when fees are enabled (PolymarketMapper parity).
 */
export function parsePolymarketTakerFeeRate(
    feesEnabled?: boolean | null,
    feeSchedule?: { rate?: number | null } | null,
): BigNumber {
    if (!feesEnabled || !feeSchedule?.rate) return BigNumber(0);
    const r = BigNumber(feeSchedule.rate);
    return r.isFinite() && r.gte(0) ? r : BigNumber(0);
}

export function computePolymarketMarketBuyShares(inputUsd: BigNumber.Value, avgPrice: BigNumber.Value): BigNumber {
    const input = BigNumber(inputUsd);
    const p = BigNumber(avgPrice);
    if (!input.isFinite() || input.lte(0) || !p.isFinite() || p.lte(0) || p.gte(1)) return BigNumber(0);
    return input.div(p).decimalPlaces(MARKET_SHARES_DECIMALS, BigNumber.ROUND_HALF_FLOOR);
}

/**
 * Taker fee in USD: shares * feeRate * price * (1 - price), rounded to 5 dp (PolymarketMarketBuyPresenter / Limit parity).
 */
export function computePolymarketTakerFeeUsd(params: {
    shares: BigNumber;
    feeRate: BigNumber;
    price: BigNumber;
}): BigNumber {
    const { shares, feeRate, price } = params;
    if (!feeRate.isFinite() || feeRate.lte(0)) return BigNumber(0);
    if (!shares.isFinite() || shares.lte(0)) return BigNumber(0);
    if (!price.isFinite() || price.lte(0) || price.gte(1)) return BigNumber(0);
    return shares
        .times(feeRate)
        .times(price)
        .times(BigNumber(1).minus(price))
        .decimalPlaces(FEE_USD_DECIMALS, BigNumber.ROUND_HALF_UP);
}

export function computePolymarketMarketBuyFeeUsd(
    inputUsd: BigNumber.Value,
    feeRate: BigNumber.Value,
    avgPrice: BigNumber.Value,
): BigNumber {
    const r = BigNumber(feeRate);
    const p = BigNumber(avgPrice);
    const shares = computePolymarketMarketBuyShares(inputUsd, p);
    return computePolymarketTakerFeeUsd({ shares, feeRate: r, price: p });
}

/**
 * Max market-buy input (USD string, ≤2dp) for the current bets balance:
 * balance minus the taker fee a full-balance order would incur (MX-18819 parity).
 * Fee-free markets (feeRate 0) fall back to the balance itself, truncated to cents.
 *
 * The fee is linear in the input, so subtracting fee(balance) under-fills by only
 * balance·k² (k = feeRate·(1-avgPrice), e.g. $0.01 on a $100 balance at 2%/mid-price)
 * — the conservative direction: amount + fee never exceeds the balance.
 */
export function computePolymarketMarketBuyMaxInputUsd(
    balanceUsd: BigNumber.Value,
    feeRate: BigNumber.Value,
    avgPrice: BigNumber.Value,
): string {
    const balance = BigNumber(balanceUsd);
    if (!balance.isFinite() || balance.lte(0)) return '0';
    const fee = computePolymarketMarketBuyFeeUsd(balance, feeRate, avgPrice);
    return normalizeBetInput(BigNumber.max(0, balance.minus(fee)).toString(), 'usd');
}
