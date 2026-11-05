import { calculateIsolatedLiquidationPrice, calculateLiquidationPrice } from '@dimensiondev/perps-core';
import type { MarginTableResponse } from '@nktkas/hyperliquid';
import BigNumber from 'bignumber.js';

interface Options {
    isLong: boolean;
    isIsolated: boolean;
    entryPrice: string;
    size: string;
    leverage: number;
    maxLeverage: number;
    /** Collateral behind the account's cross positions, isolated margin excluded. */
    crossAccountValue?: string;
    /** Maintenance margin the account's cross positions already use, this coin's included. */
    crossMaintenanceMargin?: string;
    /** The cross position already open in this coin; the order is estimated on top of it. */
    crossPosition?: { szi: string; positionValue: string };
    marginTiers?: MarginTableResponse['marginTiers'];
}

export function resolveEstimatedFillPrice({
    direction,
    limitPrice,
    markPrice,
}: {
    direction: 'buy' | 'sell';
    limitPrice: string;
    markPrice?: string;
}): string {
    const limit = new BigNumber(limitPrice);
    const mark = new BigNumber(markPrice ?? '');
    if (!mark.isFinite() || mark.lte(0)) return limitPrice;

    return direction === 'buy' ? BigNumber.minimum(limit, mark).toFixed() : BigNumber.maximum(limit, mark).toFixed();
}

export function calculateOrderLiquidationPrice(options: Options): BigNumber | null {
    const { isLong, isIsolated, entryPrice, size, leverage, maxLeverage, marginTiers } = options;
    if (isIsolated) {
        const margin = new BigNumber(entryPrice).multipliedBy(size).abs().dividedBy(leverage);
        return calculateIsolatedLiquidationPrice({
            isLong,
            referencePrice: entryPrice,
            size,
            margin: margin.toFixed(),
            maxLeverage,
            marginTiers,
        });
    }

    const accountValue = new BigNumber(options.crossAccountValue ?? '');
    if (!accountValue.isFinite() || accountValue.lte(0)) return null;

    const { crossMaintenanceMargin = '0', crossPosition } = options;
    const netSize = new BigNumber(crossPosition?.szi ?? '0').plus(isLong ? size : new BigNumber(size).negated());
    if (!netSize.isFinite() || netSize.isZero()) return null;

    // The shared formula charges maintenance margin for the resulting position, so only the other
    // positions' share comes out of the collateral here.
    const positionMaintenanceMargin = new BigNumber(crossPosition?.positionValue ?? '0')
        .multipliedBy(0.5)
        .dividedBy(maxLeverage);
    const otherMaintenanceMargin = BigNumber.maximum(
        new BigNumber(crossMaintenanceMargin).minus(positionMaintenanceMargin),
        0,
    );
    const value = new BigNumber(
        calculateLiquidationPrice({
            isLong: netSize.gt(0),
            isIsolated,
            entryPrice,
            size: netSize.abs().toFixed(),
            leverage,
            maxLeverage,
            accountValue: accountValue.minus(otherMaintenanceMargin).toFixed(),
        }),
    );
    return value.isFinite() && value.gt(0) ? value : null;
}
