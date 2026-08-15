import { describe, expect, test } from 'vitest';

import { formatMarketCap } from '../formatMarketCap';

describe('formatMarketCap', () => {
    test('formats numbers below 1000 as-is', () => {
        expect(formatMarketCap(999)).toBe('999');
        expect(formatMarketCap(1)).toBe('1');
    });

    test('abbreviates large numbers with suffixes', () => {
        expect(formatMarketCap(1500)).toBe('1.5K');
        expect(formatMarketCap(2_500_000)).toBe('2.5M');
        expect(formatMarketCap(3_100_000_000)).toBe('3.1B');
    });

    test('applies a symbol prefix', () => {
        expect(formatMarketCap(1500, 2, '$')).toBe('$1.5K');
    });

    test('caps very large bounded amounts at 999T', () => {
        expect(formatMarketCap(new Array(20).fill('9').join(''), 2, '$')).toBe('>$999T');
    });

    test('does not cap when bounded is false', () => {
        const huge = '9'.repeat(20);
        expect(formatMarketCap(huge, 2, '$', false)).not.toBe('>$999T');
    });

    test('formats small fractional amounts without scientific notation', () => {
        expect(formatMarketCap(0.5)).toBe('0.5');
        expect(formatMarketCap(0.000123, 2)).toBe('0.00012');
    });
});
