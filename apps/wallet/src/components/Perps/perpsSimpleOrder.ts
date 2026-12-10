import { canonicalizePerpsSize } from '@dimensiondev/perps-core/utils';
import BigNumber from 'bignumber.js';

/** Leverage choices of the Simple ticket; the ones above a market's maximum are left out. */
const PERPS_SIMPLE_LEVERAGE_OPTIONS = [2, 3, 5, 10] as const;

/** Leverage the Simple ticket starts at for a market the user has no position in. */
const PERPS_SIMPLE_DEFAULT_LEVERAGE = 3;

/** Quick amounts (USDC) offered while the balance covers them; Max is always offered on top. */
const PERPS_SIMPLE_QUICK_AMOUNTS = [5, 10, 25, 50, 100] as const;
const PERPS_SIMPLE_QUICK_AMOUNT_COUNT = 3;

/**
 * Hyperliquid's base taker fee (tier 0, no staking discount). HIP-3 markets charge twice the base
 * rate. An estimate only: volume tiers and growth-mode markets pay less, so this errs high.
 */
const HYPERLIQUID_BASE_TAKER_FEE_RATE = '0.00045';

type PerpsSimpleOrderError = 'enter-amount' | 'price-unavailable' | 'below-minimum';

export interface PerpsSimpleOrder {
    /** Coin size sent to Hyperliquid, rounded down to the market's size decimals. */
    size: string;
    /** Position value of `size` at the price: the amount times the leverage, after rounding. */
    notional: BigNumber;
    /** Margin the order locks: `notional / leverage`, never above the amount typed. */
    margin: BigNumber;
    /** Estimated taker plus Firefly fee to open. */
    fee: BigNumber;
    error: PerpsSimpleOrderError | null;
}

/** Leverage options a market allows, never empty: a market capped below 2x offers its maximum alone. */
export function getPerpsSimpleLeverageOptions(maxLeverage: number): number[] {
    const options = PERPS_SIMPLE_LEVERAGE_OPTIONS.filter((value) => value <= maxLeverage);
    return options.length ? options : [Math.max(1, Math.floor(maxLeverage))];
}

export function getPerpsSimpleDefaultLeverage(maxLeverage: number): number {
    return Math.max(1, Math.min(PERPS_SIMPLE_DEFAULT_LEVERAGE, Math.floor(maxLeverage)));
}

/**
 * The fee rate (a fraction of the position value) charged to open a market order.
 * `builderFee` uses Hyperliquid's unit, tenths of a basis point (`50` = 0.05%).
 */
export function getPerpsOpenFeeRate({ isHip3, builderFee }: { isHip3: boolean; builderFee?: number }): BigNumber {
    const takerRate = new BigNumber(HYPERLIQUID_BASE_TAKER_FEE_RATE).multipliedBy(isHip3 ? 2 : 1);
    const builderRate = new BigNumber(builderFee ?? 0).dividedBy(100_000);
    return takerRate.plus(builderRate.isFinite() ? builderRate : 0);
}

/**
 * Turns "the amount you put in" (margin, USDC) into a market order: size = amount × leverage / price.
 * `minimumOrderValue` is Hyperliquid's minimum position value; the exchange stays the authority.
 */
export function computePerpsSimpleOrder({
    amount,
    leverage,
    price,
    szDecimals,
    feeRate,
    minimumOrderValue,
}: {
    amount: string;
    leverage: number;
    price: string | undefined;
    szDecimals: number | undefined;
    feeRate: BigNumber.Value;
    minimumOrderValue: number;
}): PerpsSimpleOrder {
    const empty = (error: PerpsSimpleOrderError): PerpsSimpleOrder => ({
        size: '0',
        notional: new BigNumber(0),
        margin: new BigNumber(0),
        fee: new BigNumber(0),
        error,
    });
    const amountValue = new BigNumber(amount || '0');
    if (!amountValue.isFinite() || amountValue.lte(0)) return empty('enter-amount');
    const priceValue = new BigNumber(price ?? '');
    if (
        !priceValue.isFinite() ||
        priceValue.lte(0) ||
        szDecimals === undefined ||
        !Number.isFinite(leverage) ||
        leverage <= 0
    ) {
        return empty('price-unavailable');
    }

    const size = canonicalizePerpsSize(amountValue.multipliedBy(leverage).dividedBy(priceValue), szDecimals);
    const notional = new BigNumber(size).multipliedBy(priceValue);
    const margin = notional.dividedBy(leverage);
    const fee = notional.multipliedBy(feeRate);
    const error = notional.lt(minimumOrderValue) ? 'below-minimum' : null;
    return { size, notional, margin, fee, error };
}

/** The smallest amount (USDC, rounded up to the cent) whose position reaches the minimum order value. */
export function getPerpsSimpleMinimumAmount(minimumOrderValue: number, leverage: number): string {
    if (!Number.isFinite(leverage) || leverage <= 0) return String(minimumOrderValue);
    return new BigNumber(minimumOrderValue).dividedBy(leverage).decimalPlaces(2, BigNumber.ROUND_UP).toFixed(2);
}

/**
 * The most the user can put in: what is available to trade, less the fee to open, so a Max order is
 * not rejected for margin. Rounded down to the cent; '0' when nothing is available.
 */
export function getPerpsSimpleMaxAmount({
    available,
    leverage,
    feeRate,
}: {
    available: string | undefined;
    leverage: number;
    feeRate: BigNumber.Value;
}): string {
    const availableValue = new BigNumber(available ?? '');
    if (!availableValue.isFinite() || availableValue.lte(0) || !Number.isFinite(leverage) || leverage <= 0) {
        return '0';
    }
    const max = availableValue.dividedBy(new BigNumber(feeRate).multipliedBy(leverage).plus(1));
    return max.decimalPlaces(2, BigNumber.ROUND_DOWN).toFixed(2);
}

/**
 * Up to three quick amounts the balance covers, smallest first. `reachesMinimum` drops the amounts
 * whose position would round below the minimum order value at the chosen leverage.
 */
export function getPerpsSimpleQuickAmounts(maxAmount: string, reachesMinimum: (amount: number) => boolean): number[] {
    const max = new BigNumber(maxAmount);
    if (!max.isFinite()) return [];
    return PERPS_SIMPLE_QUICK_AMOUNTS.filter((value) => max.gte(value) && reachesMinimum(value)).slice(
        0,
        PERPS_SIMPLE_QUICK_AMOUNT_COUNT,
    );
}
