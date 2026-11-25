import { describe, expect, it } from 'vitest';

import { formatOutcomePriceCents, isNewPredictionMarket } from '#/helpers/prediction/predictionMarketDisplay.js';

describe('formatOutcomePriceCents', () => {
    it('formats a price as cents with one decimal, rounding down', () => {
        expect(formatOutcomePriceCents('0.899')).toBe('89.9¢');
        expect(formatOutcomePriceCents('0.1')).toBe('10.0¢');
        expect(formatOutcomePriceCents('0.12345')).toBe('12.3¢');
    });

    it('falls back to even odds for a missing or out-of-range price', () => {
        expect(formatOutcomePriceCents(undefined)).toBe('50¢');
        expect(formatOutcomePriceCents('')).toBe('50¢');
        expect(formatOutcomePriceCents('abc')).toBe('50¢');
        expect(formatOutcomePriceCents('1.2')).toBe('50¢');
    });
});

describe('isNewPredictionMarket', () => {
    const now = Date.parse('2026-11-18T12:00:00Z');

    it('is new within a day of the start date', () => {
        expect(isNewPredictionMarket('2026-11-18T00:00:00Z', now)).toBe(true);
    });

    it('is not new a day or more after the start date', () => {
        expect(isNewPredictionMarket('2026-11-17T12:00:00Z', now)).toBe(false);
    });

    it('is not new before it starts or without a valid start date', () => {
        expect(isNewPredictionMarket('2026-11-19T00:00:00Z', now)).toBe(false);
        expect(isNewPredictionMarket(undefined, now)).toBe(false);
        expect(isNewPredictionMarket('not a date', now)).toBe(false);
    });
});
