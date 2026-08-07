import { describe, expect, test } from 'vitest';

import { humanize, nFormatter } from '#/helpers/formatCommentCounts.js';

describe('humanize', () => {
    test('adds thousands separators', () => {
        expect(humanize(1234567)).toBe('1,234,567');
    });

    test('returns an empty string for NaN or a non-number', () => {
        expect(humanize(NaN)).toBe('');
        expect(humanize('x' as unknown as number)).toBe('');
    });
});

describe('nFormatter', () => {
    test('returns "0" for NaN or a non-number', () => {
        expect(nFormatter(NaN)).toBe('0');
        expect(nFormatter('x' as unknown as number)).toBe('0');
    });

    test('leaves small integers under 1000 as plain numbers', () => {
        expect(nFormatter(0)).toBe('0');
        expect(nFormatter(999)).toBe('999');
    });

    test('abbreviates with k/M/B SI suffixes at the standard thresholds', () => {
        expect(nFormatter(1000)).toBe('1k');
        expect(nFormatter(1500)).toBe('1.5k');
        expect(nFormatter(1500000)).toBe('1.5M');
        expect(nFormatter(1234567890)).toBe('1.2B');
    });

    test('formats fractional values below 1 directly, without a SI suffix', () => {
        expect(nFormatter(0.5)).toBe('0.5');
        expect(nFormatter(0.5, 2)).toBe('0.5');
    });

    test('respects the useFloor flag instead of rounding', () => {
        expect(nFormatter(1999, 1, true)).toBe('1.9k');
    });

    test('falls back to "0" for negative numbers (no lookup entry matches)', () => {
        expect(nFormatter(-5000)).toBe('0');
    });
});
