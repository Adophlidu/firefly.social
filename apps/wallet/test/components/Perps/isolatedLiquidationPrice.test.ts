import { describe, expect, it } from 'vitest';

import { calculateIsolatedLiquidationPrice } from '#/components/Perps/isolatedLiquidationPrice.js';

describe('calculateIsolatedLiquidationPrice', () => {
    it('matches the clearinghouse estimate for an open isolated position', () => {
        const result = calculateIsolatedLiquidationPrice({
            isLong: true,
            referencePrice: '2985.9',
            size: '0.0335',
            margin: '4.967826',
            maxLeverage: 50,
        });

        expect(result?.toFixed(2)).toBe('2866.27');
    });

    it('moves a long liquidation price lower when margin is added', () => {
        const current = calculateIsolatedLiquidationPrice({
            isLong: true,
            referencePrice: '100',
            size: '1',
            margin: '20',
            maxLeverage: 10,
        });
        const adjusted = calculateIsolatedLiquidationPrice({
            isLong: true,
            referencePrice: '100',
            size: '1',
            margin: '30',
            maxLeverage: 10,
        });

        expect(current?.toFixed(6)).toBe('84.210526');
        expect(adjusted?.toFixed(6)).toBe('73.684211');
    });

    it('moves a short liquidation price higher when margin is added', () => {
        const current = calculateIsolatedLiquidationPrice({
            isLong: false,
            referencePrice: '100',
            size: '1',
            margin: '20',
            maxLeverage: 10,
        });
        const adjusted = calculateIsolatedLiquidationPrice({
            isLong: false,
            referencePrice: '100',
            size: '1',
            margin: '30',
            maxLeverage: 10,
        });

        expect(current?.toFixed(6)).toBe('114.285714');
        expect(adjusted?.toFixed(6)).toBe('123.809524');
    });

    it('moves the liquidation price closer when margin is removed', () => {
        const adjusted = calculateIsolatedLiquidationPrice({
            isLong: true,
            referencePrice: '100',
            size: '1',
            margin: '15',
            maxLeverage: 10,
        });

        expect(adjusted?.toFixed(6)).toBe('89.473684');
    });

    it('applies the maintenance deduction for the matching margin tier', () => {
        const tiers = [
            { lowerBound: '0', maxLeverage: 10 },
            { lowerBound: '90000', maxLeverage: 5 },
        ];

        expect(
            calculateIsolatedLiquidationPrice({
                isLong: true,
                referencePrice: '100',
                size: '1000',
                margin: '10000',
                maxLeverage: 10,
                marginTiers: tiers,
            })?.toFixed(2),
        ).toBe('95.00');
        expect(
            calculateIsolatedLiquidationPrice({
                isLong: true,
                referencePrice: '100',
                size: '1000',
                margin: '20000',
                maxLeverage: 10,
                marginTiers: tiers,
            })?.toFixed(6),
        ).toBe('84.210526');
    });

    it('does not estimate with incomplete position inputs', () => {
        expect(
            calculateIsolatedLiquidationPrice({
                isLong: true,
                referencePrice: '',
                size: '1',
                margin: '20',
                maxLeverage: 10,
            }),
        ).toBeNull();
    });
});
