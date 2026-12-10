import BigNumber from 'bignumber.js';

/**
 * How far the price has to move against the position to reach the liquidation price, in percent of
 * `referencePrice`: 0 once the price has crossed it, null when either price is unknown.
 */
export function getPerpsLiquidationDistancePercent({
    referencePrice,
    liquidationPrice,
    isLong,
}: {
    referencePrice: BigNumber.Value | undefined | null;
    liquidationPrice: BigNumber.Value | undefined | null;
    isLong: boolean;
}): BigNumber | null {
    const reference = new BigNumber(referencePrice ?? '');
    const liquidation = new BigNumber(liquidationPrice ?? '');
    if (!reference.isFinite() || reference.lte(0) || !liquidation.isFinite() || liquidation.lte(0)) return null;
    const distance = (isLong ? reference.minus(liquidation) : liquidation.minus(reference))
        .dividedBy(reference)
        .multipliedBy(100);
    return distance.gte(0) ? distance : new BigNumber(0);
}

export type PerpsLiquidationDistanceTone = 'neutral' | 'warn' | 'danger';

/** Danger within 5% of liquidation, warn within 10%. */
export function getPerpsLiquidationDistanceTone(distancePercent: BigNumber.Value): PerpsLiquidationDistanceTone {
    const distance = new BigNumber(distancePercent);
    if (!distance.isFinite()) return 'neutral';
    if (distance.lte(5)) return 'danger';
    if (distance.lte(10)) return 'warn';
    return 'neutral';
}
