import { describe, expect, it } from 'vitest';

import { computePolymarketAvgFillPrice } from '@/helpers/polymarketFillPrice';

describe('computePolymarketAvgFillPrice', () => {
    it('returns the real fill price from the executed amounts', () => {
        // USDC spent 10.00 ÷ shares filled 20.4081 ≈ 0.4899
        const price = computePolymarketAvgFillPrice('10', '20.4081');
        expect(price).toBeCloseTo(0.4899, 3);
    });

    it('accepts numeric amounts', () => {
        const price = computePolymarketAvgFillPrice(10, 20.4081);
        expect(price).toBeCloseTo(0.4899, 3);
    });

    it('matches the numeric form for string amounts', () => {
        const fromStrings = computePolymarketAvgFillPrice('10', '20.4081');
        const fromNumbers = computePolymarketAvgFillPrice(10, 20.4081);
        expect(fromStrings).toBe(fromNumbers);
    });

    it('returns undefined when takingAmount is missing', () => {
        expect(computePolymarketAvgFillPrice(undefined, '20')).toBeUndefined();
    });

    it('returns undefined when makingAmount is missing', () => {
        expect(computePolymarketAvgFillPrice('10', undefined)).toBeUndefined();
    });

    it('returns undefined when takingAmount is zero', () => {
        expect(computePolymarketAvgFillPrice(0, '20')).toBeUndefined();
    });

    it('returns undefined when makingAmount is zero', () => {
        expect(computePolymarketAvgFillPrice('10', 0)).toBeUndefined();
    });

    it('returns undefined for negative amounts', () => {
        expect(computePolymarketAvgFillPrice('-10', '20')).toBeUndefined();
        expect(computePolymarketAvgFillPrice('10', '-20')).toBeUndefined();
    });

    it('returns undefined for non-finite amounts', () => {
        expect(computePolymarketAvgFillPrice(NaN, '20')).toBeUndefined();
        expect(computePolymarketAvgFillPrice('10', NaN)).toBeUndefined();
        expect(computePolymarketAvgFillPrice(Infinity, '20')).toBeUndefined();
    });

    it('returns undefined when the ratio is >= 1 (inverted maker/taker)', () => {
        // taking 10 / making 5 = 2.0 — not a valid share price, fall back to bestAsk
        expect(computePolymarketAvgFillPrice('10', '5')).toBeUndefined();
    });

    it('returns undefined when the ratio equals 1', () => {
        expect(computePolymarketAvgFillPrice('10', '10')).toBeUndefined();
    });

    it('returns a price just under 1', () => {
        expect(computePolymarketAvgFillPrice('9.9', '10')).toBeCloseTo(0.99, 5);
    });
});
