import type { MarginTableResponse } from '@nktkas/hyperliquid';
import BigNumber from 'bignumber.js';

interface Options {
    isLong: boolean;
    referencePrice: string;
    size: string;
    margin: string;
    maxLeverage: number;
    marginTiers?: MarginTableResponse['marginTiers'];
}

export function calculateIsolatedLiquidationPrice({
    isLong,
    referencePrice,
    size,
    margin,
    maxLeverage,
    marginTiers,
}: Options): BigNumber | null {
    const price = new BigNumber(referencePrice);
    const positionSize = new BigNumber(size).abs();
    const isolatedMargin = new BigNumber(margin);
    if (
        !price.isFinite() ||
        price.lte(0) ||
        !positionSize.isFinite() ||
        positionSize.lte(0) ||
        !isolatedMargin.isFinite() ||
        isolatedMargin.lte(0) ||
        !Number.isFinite(maxLeverage) ||
        maxLeverage <= 0
    ) {
        return null;
    }

    const tiers = marginTiers?.length ? marginTiers : [{ lowerBound: '0', maxLeverage }];
    const side = isLong ? 1 : -1;
    let maintenanceDeduction = new BigNumber(0);
    let previousMaintenanceRate: BigNumber | undefined;

    for (const [index, tier] of tiers.entries()) {
        const lowerBound = new BigNumber(tier.lowerBound);
        const maintenanceRate = new BigNumber(0.5).dividedBy(tier.maxLeverage);
        if (!lowerBound.isFinite() || !maintenanceRate.isFinite() || maintenanceRate.lte(0)) return null;

        if (previousMaintenanceRate) {
            maintenanceDeduction = maintenanceDeduction.plus(
                lowerBound.multipliedBy(maintenanceRate.minus(previousMaintenanceRate)),
            );
        }

        const maintenanceAtReference = price
            .multipliedBy(positionSize)
            .multipliedBy(maintenanceRate)
            .minus(maintenanceDeduction);
        const marginAvailable = isolatedMargin.minus(maintenanceAtReference);
        const denominator = positionSize.multipliedBy(new BigNumber(1).minus(maintenanceRate.multipliedBy(side)));
        const liquidationPrice = price.minus(new BigNumber(side).multipliedBy(marginAvailable).dividedBy(denominator));
        const liquidationNotional = liquidationPrice.multipliedBy(positionSize);
        const nextLowerBound = tiers[index + 1] ? new BigNumber(tiers[index + 1].lowerBound) : null;
        const isMatchingTier =
            liquidationNotional.gte(lowerBound) && (!nextLowerBound || liquidationNotional.lt(nextLowerBound));

        if (isMatchingTier) return liquidationPrice.gt(0) && liquidationPrice.lte(1e15) ? liquidationPrice : null;
        previousMaintenanceRate = maintenanceRate;
    }

    return null;
}
