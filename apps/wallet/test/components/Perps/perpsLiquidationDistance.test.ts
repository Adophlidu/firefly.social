import { describe, expect, it } from 'vitest';

import {
    getPerpsLiquidationDistancePercent,
    getPerpsLiquidationDistanceTone,
} from '#/components/Perps/perpsLiquidationDistance.js';

describe('getPerpsLiquidationDistancePercent', () => {
    it('measures how far the price has to fall for a long and rise for a short', () => {
        expect(
            getPerpsLiquidationDistancePercent({
                referencePrice: '100',
                liquidationPrice: '87.6',
                isLong: true,
            })?.toFixed(),
        ).toBe('12.4');
        expect(
            getPerpsLiquidationDistancePercent({
                referencePrice: '100',
                liquidationPrice: '105',
                isLong: false,
            })?.toFixed(),
        ).toBe('5');
    });

    it('reports 0 once the price has crossed the liquidation price', () => {
        expect(
            getPerpsLiquidationDistancePercent({
                referencePrice: '80',
                liquidationPrice: '87.6',
                isLong: true,
            })?.toFixed(),
        ).toBe('0');
    });

    it('is unknown without both prices', () => {
        expect(
            getPerpsLiquidationDistancePercent({ referencePrice: '100', liquidationPrice: null, isLong: true }),
        ).toBeNull();
        expect(
            getPerpsLiquidationDistancePercent({ referencePrice: undefined, liquidationPrice: '90', isLong: true }),
        ).toBeNull();
        expect(
            getPerpsLiquidationDistancePercent({ referencePrice: '100', liquidationPrice: '0', isLong: true }),
        ).toBeNull();
    });
});

describe('getPerpsLiquidationDistanceTone', () => {
    it('warns within 10% and turns to danger within 5%', () => {
        expect(getPerpsLiquidationDistanceTone('12.4')).toBe('neutral');
        expect(getPerpsLiquidationDistanceTone('10')).toBe('warn');
        expect(getPerpsLiquidationDistanceTone('5.1')).toBe('warn');
        expect(getPerpsLiquidationDistanceTone('5')).toBe('danger');
        expect(getPerpsLiquidationDistanceTone('0')).toBe('danger');
    });
});
