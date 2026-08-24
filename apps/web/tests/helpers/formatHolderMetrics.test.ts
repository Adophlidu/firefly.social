import { describe, expect, test } from 'vitest';

import {
    formatHolderCount,
    formatHolderPercentage,
    formatTopHoldingPercentage,
    formatHolderValue,
} from '#/helpers/formatHolderMetrics.js';

describe('formatHolderCount', () => {
    test('abbreviates thousands', () => {
        expect(formatHolderCount(27_000)).toBe('27K');
    });

    test('abbreviates millions', () => {
        expect(formatHolderCount(2_000_000)).toBe('2M');
    });

    test('keeps sub-1000 counts verbatim', () => {
        expect(formatHolderCount(999)).toBe('999');
    });

    test('returns -- for NaN', () => {
        expect(formatHolderCount(Number.NaN)).toBe('--');
    });
});

describe('formatHolderValue', () => {
    test('abbreviates USD values at or above 1 with one decimal', () => {
        expect(formatHolderValue('246900')).toBe('$246.9K');
        expect(formatHolderValue('1234.56')).toBe('$1.2K');
        expect(formatHolderValue('1')).toBe('$1');
    });

    test('formats sub-1 values with two decimals', () => {
        expect(formatHolderValue('0.532')).toBe('$0.53');
        expect(formatHolderValue('0.5')).toBe('$0.50');
        expect(formatHolderValue('0')).toBe('$0.00');
    });

    test('returns -- for unparsable values', () => {
        expect(formatHolderValue('abc')).toBe('--');
        expect(formatHolderValue('')).toBe('--');
    });
});

describe('formatHolderPercentage', () => {
    test('keeps at most two decimals', () => {
        expect(formatHolderPercentage('2.5')).toBe('2.5%');
        expect(formatHolderPercentage('46.85')).toBe('46.85%');
    });

    test('trims trailing zeros', () => {
        expect(formatHolderPercentage('2.50')).toBe('2.5%');
        expect(formatHolderPercentage('2')).toBe('2%');
        expect(formatHolderPercentage('0')).toBe('0%');
    });

    test('returns -- for unparsable values', () => {
        expect(formatHolderPercentage('abc')).toBe('--');
    });
});

describe('formatTopHoldingPercentage', () => {
    test('formats distribution strings like row percentages', () => {
        expect(formatTopHoldingPercentage('46.80')).toBe('46.8%');
        expect(formatTopHoldingPercentage('3.25')).toBe('3.25%');
    });
});
