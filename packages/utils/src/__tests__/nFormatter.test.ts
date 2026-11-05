import { describe, expect, test } from 'vitest';

import { formatCompactCount, humanize, nFormatter } from '../nFormatter';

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

describe('formatCompactCount', () => {
    test('abbreviates integer counts with one decimal and drops a trailing zero', () => {
        expect(formatCompactCount(999)).toBe('999');
        expect(formatCompactCount(1000)).toBe('1k');
        expect(formatCompactCount(1500)).toBe('1.5k');
        expect(formatCompactCount(1999)).toBe('2k');
        expect(formatCompactCount(1_500_000)).toBe('1.5M');
        expect(formatCompactCount(1_234_567_890)).toBe('1.2B');
        expect(formatCompactCount('5000260')).toBe('5M');
        expect(formatCompactCount('4999931')).toBe('5M');
    });

    test('promotes a rounded 1000 of a tier to the next prefix', () => {
        expect(formatCompactCount(999_950)).toBe('1M');
    });

    test('keeps the sign of a negative count', () => {
        expect(formatCompactCount(-20)).toBe('-20');
        expect(formatCompactCount('-1500')).toBe('-1.5k');
    });

    test('formats integers past the safe-number range from their decimal string', () => {
        expect(formatCompactCount('5000000000000000000')).toBe('5E');
    });

    test('returns the original string for a non-integer, and "0" for a bad number', () => {
        expect(formatCompactCount('5000260 credits')).toBe('5000260 credits');
        expect(formatCompactCount(Number.NaN)).toBe('0');
        expect(formatCompactCount(1.5)).toBe('1.5');
    });
});
