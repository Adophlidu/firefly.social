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
            position: { szi: '-0.117', positionValue: '44.38044' },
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
                position: { szi: '-0.117', positionValue: '44.38044' },
            }),
        ).toBeNull();
    });

    it('never puts the collateral below the initial margin of the resulting position', () => {
        // 13.87 of cross collateral cannot open 199 USDC at 5x; Hyperliquid showed 69.366.
        const beyondBalance = calculateOrderLiquidationPrice({
            isLong: true,
            isIsolated: false,
            entryPrice: '82.38',
            size: '2.42',
            leverage: 5,
            maxLeverage: 10,
            crossAccountValue: '14.98',
            crossMaintenanceMargin: '1.11',
        });
        // Selling 400 USDC on top of a 0.117 short; Hyperliquid showed 387.49.
        const onTopOfPosition = calculateOrderLiquidationPrice({
            isLong: false,
            isIsolated: false,
            entryPrice: '378.26',
            size: '1.057',
            leverage: 20,
            maxLeverage: 20,
            crossAccountValue: '14.98',
            crossMaintenanceMargin: '1.11',
            position: { szi: '-0.117', positionValue: '44.26' },
        });

        expect(beyondBalance?.toFixed(2)).toBe('69.37');
        expect(onTopOfPosition?.toFixed(2)).toBe('387.49');
    });

    it('takes the side of the resulting position for an isolated order', () => {
        const options = {
            isLong: true,
            isIsolated: true,
            entryPrice: '2416.8',
            leverage: 3,
            maxLeverage: 25,
            position: { szi: '-0.0197', positionValue: '47.61' },
        };

        // Buying into an isolated short: still short after 0.0082, long after 0.0248.
        // Hyperliquid showed 3,159.2 and 1,644.6.
        expect(calculateOrderLiquidationPrice({ ...options, size: '0.0082' })?.toFixed(1)).toBe('3159.2');
        expect(calculateOrderLiquidationPrice({ ...options, size: '0.0248' })?.toFixed(1)).toBe('1644.1');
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
