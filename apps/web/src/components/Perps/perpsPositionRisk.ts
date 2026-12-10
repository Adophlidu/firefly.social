import BigNumber from 'bignumber.js';

type NumericInput = string | number | null | undefined;

type PerpsLiquidationTone = 'neutral' | 'warn' | 'danger';

/** At or under this share of the mark price the liquidation distance is shown as a warning. */
const PERPS_LIQUIDATION_WARN_RATIO = 0.1;
/** At or under this share of the mark price the liquidation distance is shown as a danger. */
const PERPS_LIQUIDATION_DANGER_RATIO = 0.05;

function toPositiveNumber(value: NumericInput) {
    if (value === null || value === undefined || value === '') return null;
    const number = new BigNumber(value);
    return number.isFinite() && number.gt(0) ? number : null;
}

export interface PerpsLiquidationDistance {
    /** How far the mark price can move against the position before liquidation, as a share of the mark (0.124 = 12.4%). */
    ratio: number;
    tone: PerpsLiquidationTone;
}

/**
 * Distance from the mark price to the liquidation price, in the direction that hurts the position:
 * down for a long, up for a short. A mark already past the liquidation price reads as 0.
 * Returns null when there is no liquidation price (fully collateralised) or an input is not a positive number.
 */
export function getPerpsLiquidationDistance({
    markPrice,
    liquidationPrice,
    isLong,
}: {
    markPrice: NumericInput;
    liquidationPrice: NumericInput;
    isLong: boolean;
}): PerpsLiquidationDistance | null {
    const mark = toPositiveNumber(markPrice);
    const liquidation = toPositiveNumber(liquidationPrice);
    if (!mark || !liquidation) return null;
    const distance = isLong ? mark.minus(liquidation) : liquidation.minus(mark);
    const ratio = BigNumber.max(distance.dividedBy(mark), 0).toNumber();
    const tone: PerpsLiquidationTone =
        ratio <= PERPS_LIQUIDATION_DANGER_RATIO ? 'danger' : ratio <= PERPS_LIQUIDATION_WARN_RATIO ? 'warn' : 'neutral';
    return { ratio, tone };
}

export interface PerpsPositionPnl {
    /** Unrealised PnL in USD at `markPrice`. */
    pnl: BigNumber;
    /** PnL over the initial margin (entry notional / leverage), as a ratio; null without a usable leverage. */
    returnOnEquity: BigNumber | null;
}

/**
 * Unrealised PnL of a position at a given price, computed locally so the chart can follow every
 * tick without waiting for the next account snapshot. `size` is signed (negative for a short).
 */
export function getPerpsPositionPnl({
    size,
    entryPrice,
    markPrice,
    leverage,
}: {
    size: NumericInput;
    entryPrice: NumericInput;
    markPrice: NumericInput;
    leverage: NumericInput;
}): PerpsPositionPnl | null {
    if (size === null || size === undefined || size === '') return null;
    const signedSize = new BigNumber(size);
    const entry = toPositiveNumber(entryPrice);
    const mark = toPositiveNumber(markPrice);
    if (!signedSize.isFinite() || signedSize.isZero() || !entry || !mark) return null;
    const pnl = signedSize.multipliedBy(mark.minus(entry));
    const leverageValue = toPositiveNumber(leverage);
    const initialMargin = leverageValue ? signedSize.abs().multipliedBy(entry).dividedBy(leverageValue) : null;
    return {
        pnl,
        returnOnEquity: initialMargin?.gt(0) ? pnl.dividedBy(initialMargin) : null,
    };
}
