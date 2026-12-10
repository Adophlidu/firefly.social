import { describe, expect, it } from 'vitest';

import { getPerpsLiquidationDistance, getPerpsPositionPnl } from '#/components/Perps/perpsPositionRisk.js';

describe('getPerpsLiquidationDistance', () => {
    it('measures a long downwards from the mark', () => {
        const result = getPerpsLiquidationDistance({ markPrice: '100', liquidationPrice: '87.6', isLong: true });
        expect(result?.ratio).toBeCloseTo(0.124);
        expect(result?.tone).toBe('neutral');
    });

    it('measures a short upwards from the mark', () => {
        const result = getPerpsLiquidationDistance({ markPrice: '100', liquidationPrice: '108', isLong: false });
        expect(result?.ratio).toBeCloseTo(0.08);
        expect(result?.tone).toBe('warn');
    });

    it('uses the warn tone at 10% and the danger tone at 5%', () => {
        expect(getPerpsLiquidationDistance({ markPrice: 100, liquidationPrice: 90, isLong: true })?.tone).toBe('warn');
        expect(getPerpsLiquidationDistance({ markPrice: 100, liquidationPrice: 95, isLong: true })?.tone).toBe(
            'danger',
        );
        expect(getPerpsLiquidationDistance({ markPrice: 100, liquidationPrice: 89.9, isLong: true })?.tone).toBe(
            'neutral',
        );
    });

    it('reads a mark already past the liquidation price as 0', () => {
        expect(getPerpsLiquidationDistance({ markPrice: '80', liquidationPrice: '85', isLong: true })).toEqual({
            ratio: 0,
            tone: 'danger',
        });
        expect(getPerpsLiquidationDistance({ markPrice: '120', liquidationPrice: '110', isLong: false })).toEqual({
            ratio: 0,
            tone: 'danger',
        });
    });

    it('returns null without a liquidation price', () => {
        expect(getPerpsLiquidationDistance({ markPrice: '100', liquidationPrice: null, isLong: true })).toBeNull();
        expect(getPerpsLiquidationDistance({ markPrice: '100', liquidationPrice: undefined, isLong: true })).toBeNull();
        expect(getPerpsLiquidationDistance({ markPrice: '100', liquidationPrice: '', isLong: true })).toBeNull();
    });

    it('returns null for zero or invalid inputs', () => {
        expect(getPerpsLiquidationDistance({ markPrice: '0', liquidationPrice: '90', isLong: true })).toBeNull();
        expect(getPerpsLiquidationDistance({ markPrice: 'abc', liquidationPrice: '90', isLong: true })).toBeNull();
        expect(getPerpsLiquidationDistance({ markPrice: '100', liquidationPrice: '0', isLong: true })).toBeNull();
        expect(getPerpsLiquidationDistance({ markPrice: '100', liquidationPrice: '-5', isLong: true })).toBeNull();
        expect(getPerpsLiquidationDistance({ markPrice: Number.NaN, liquidationPrice: '90', isLong: true })).toBeNull();
    });
});

describe('getPerpsPositionPnl', () => {
    it('computes a long in profit with ROE over the initial margin', () => {
        const result = getPerpsPositionPnl({ size: '2', entryPrice: '100', markPrice: '110', leverage: 10 });
        expect(result?.pnl.toNumber()).toBe(20);
        // Initial margin 2 * 100 / 10 = 20.
        expect(result?.returnOnEquity?.toNumber()).toBe(1);
    });

    it('computes a short from a negative size', () => {
        const result = getPerpsPositionPnl({ size: '-2', entryPrice: '100', markPrice: '110', leverage: 5 });
        expect(result?.pnl.toNumber()).toBe(-20);
        expect(result?.returnOnEquity?.toNumber()).toBe(-0.5);
    });

    it('keeps the PnL but drops the ROE without a usable leverage', () => {
        const result = getPerpsPositionPnl({ size: '1', entryPrice: '100', markPrice: '90', leverage: 0 });
        expect(result?.pnl.toNumber()).toBe(-10);
        expect(result?.returnOnEquity).toBeNull();
    });

    it('returns null for an empty or invalid position', () => {
        expect(getPerpsPositionPnl({ size: '0', entryPrice: '100', markPrice: '110', leverage: 10 })).toBeNull();
        expect(getPerpsPositionPnl({ size: '', entryPrice: '100', markPrice: '110', leverage: 10 })).toBeNull();
        expect(getPerpsPositionPnl({ size: '1', entryPrice: '0', markPrice: '110', leverage: 10 })).toBeNull();
        expect(getPerpsPositionPnl({ size: '1', entryPrice: '100', markPrice: 'x', leverage: 10 })).toBeNull();
    });
});
