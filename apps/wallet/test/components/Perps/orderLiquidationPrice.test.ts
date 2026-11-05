import { describe, expect, it } from 'vitest';

import { calculateOrderLiquidationPrice, resolveEstimatedFillPrice } from '#/components/Perps/orderLiquidationPrice.js';

describe('calculateOrderLiquidationPrice', () => {
    it('uses the shared isolated-margin calculation for an isolated order', () => {
        const result = calculateOrderLiquidationPrice({
            isLong: true,
            isIsolated: true,
            entryPrice: '100',
            size: '1',
            leverage: 5,
            maxLeverage: 10,
        });

        expect(result?.toFixed(6)).toBe('84.210526');
    });

    it('uses full account equity instead of available-to-trade for cross margin', () => {
        const result = calculateOrderLiquidationPrice({
            isLong: true,
            isIsolated: false,
            entryPrice: '66049',
            size: '0.00015',
            leverage: 24,
            maxLeverage: 40,
            crossAccountValue: '8.9167640625',
        });

        expect(result?.toFixed(1)).toBe('6687.5');
    });

    it('updates the estimate when the live account equity changes', () => {
        const result = calculateOrderLiquidationPrice({
            isLong: true,
            isIsolated: false,
            entryPrice: '66049',
            size: '0.00015',
            leverage: 24,
            maxLeverage: 40,
            crossAccountValue: '8.9248665',
        });

        expect(result?.toFixed(1)).toBe('6632.8');
    });

    it('leaves out the margin that other positions hold in a unified account', () => {
        // 29.471243 USDC in spot, 14.50922 of it locked in an isolated ETH short, and a cross TSLA
        // short on another DEX using 1.107171 of maintenance margin. Hyperliquid showed 52,821.
        const result = calculateOrderLiquidationPrice({
            isLong: true,
            isIsolated: false,
            entryPrice: '80431.5',
            size: '0.00049',
            leverage: 5,
            maxLeverage: 40,
            crossAccountValue: '14.962023',
            crossMaintenanceMargin: '1.107171',
        });

        expect(result?.toFixed(0)).toBe('52816');
    });

    it('estimates on top of the cross position already open in the coin', () => {
        const options = {
            isIsolated: false,
            entryPrice: '379.32',
            size: '0.052',
            leverage: 20,
            maxLeverage: 20,
            crossAccountValue: '14.868793',
            crossMaintenanceMargin: '1.109511',
            crossPosition: { szi: '-0.117', positionValue: '44.38044' },
        };

        // Adding to the short, then reducing it. Hyperliquid showed 455.84 and about 593 for this account.
        expect(calculateOrderLiquidationPrice({ ...options, isLong: false })?.toFixed(2)).toBe('455.90');
        expect(calculateOrderLiquidationPrice({ ...options, isLong: true })?.toFixed(2)).toBe('593.24');
    });

    it('has no estimate for an order that closes the cross position', () => {
        expect(
            calculateOrderLiquidationPrice({
                isLong: true,
                isIsolated: false,
                entryPrice: '379.32',
                size: '0.117',
                leverage: 20,
                maxLeverage: 20,
                crossAccountValue: '14.868793',
                crossMaintenanceMargin: '1.109511',
                crossPosition: { szi: '-0.117', positionValue: '44.38044' },
            }),
        ).toBeNull();
    });

    it('uses the mark price for a marketable limit order', () => {
        const entryPrice = resolveEstimatedFillPrice({
            direction: 'buy',
            limitPrice: '66049',
            markPrice: '65866.96375',
        });
        const result = calculateOrderLiquidationPrice({
            isLong: true,
            isIsolated: false,
            entryPrice,
            size: '0.00015',
            leverage: 24,
            maxLeverage: 40,
            crossAccountValue: '8.910759',
        });

        expect(result?.toFixed(1)).toBe('6543.7');
    });

    it('uses the limit price while an order rests on the book', () => {
        expect(
            resolveEstimatedFillPrice({
                direction: 'buy',
                limitPrice: '65000',
                markPrice: '65866',
            }),
        ).toBe('65000');
        expect(
            resolveEstimatedFillPrice({
                direction: 'sell',
                limitPrice: '67000',
                markPrice: '65866',
            }),
        ).toBe('67000');
    });

    it('does not estimate cross liquidation without account equity', () => {
        expect(
            calculateOrderLiquidationPrice({
                isLong: true,
                isIsolated: false,
                entryPrice: '66049',
                size: '0.00015',
                leverage: 24,
                maxLeverage: 40,
            }),
        ).toBeNull();
    });
});
