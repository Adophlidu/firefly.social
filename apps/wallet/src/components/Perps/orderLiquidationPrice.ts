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
    /** The position already open in this coin, in the order's margin mode; the order is estimated on top of it. */
    position?: { szi: string; positionValue: string };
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
    const { isLong, isIsolated, entryPrice, size, leverage, maxLeverage, marginTiers, position } = options;
    // Hyperliquid estimates the position the order leaves behind, not the order alone.
    const netSize = new BigNumber(position?.szi ?? '0').plus(isLong ? size : new BigNumber(size).negated());
    if (!netSize.isFinite() || netSize.isZero()) return null;

    const initialMargin = netSize.abs().multipliedBy(entryPrice).dividedBy(leverage);
    if (isIsolated) {
        return calculateIsolatedLiquidationPrice({
            isLong: netSize.gt(0),
            referencePrice: entryPrice,
            size: netSize.abs().toFixed(),
            margin: initialMargin.toFixed(),
            maxLeverage,
            marginTiers,
        });
    }

    const accountValue = new BigNumber(options.crossAccountValue ?? '');
    if (!accountValue.isFinite() || accountValue.lte(0)) return null;

    // The shared formula charges maintenance margin for the resulting position, so only the other
    // positions' share comes out of the collateral here.
    const positionMaintenanceMargin = new BigNumber(position?.positionValue ?? '0')
        .multipliedBy(0.5)
        .dividedBy(maxLeverage);
    const otherMaintenanceMargin = BigNumber.maximum(
        new BigNumber(options.crossMaintenanceMargin ?? '0').minus(positionMaintenanceMargin),
        0,
    );
    // Hyperliquid assumes the account can afford the position, so the collateral is never below its
    // initial margin: an order beyond the balance is estimated at the selected leverage.
    const collateral = BigNumber.maximum(accountValue.minus(otherMaintenanceMargin), initialMargin);
    const value = new BigNumber(
        calculateLiquidationPrice({
            isLong: netSize.gt(0),
            isIsolated,
            entryPrice,
            size: netSize.abs().toFixed(),
            leverage,
            maxLeverage,
            accountValue: collateral.toFixed(),
        }),
    );
    return value.isFinite() && value.gt(0) ? value : null;
}
