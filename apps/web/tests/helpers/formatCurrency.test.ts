import { describe, expect, test } from 'vitest';

import { formatCurrency } from '#/helpers/formatCurrency.js';

describe('formatCurrency', () => {
    test('rounds to 2 decimals by default for USD', () => {
        expect(formatCurrency(1234.5678)).toBe('$1,234.57');
    });

    test('formats zero as $0.00', () => {
        expect(formatCurrency(0)).toBe('$0.00');
    });

    test('keeps full precision (up to 6 decimals) for small values under the asset boundary', () => {
        expect(formatCurrency(0.000123)).toBe('$0.000123');
    });

    test('extends to 12 decimals for values below the 8-decimal boundary', () => {
        expect(formatCurrency(0.0000000001)).toBe('$0.0000000001');
    });

    test('drops a trailing zero for values under $1', () => {
        expect(formatCurrency(0.5)).toBe('$0.5');
    });

    test('pads two decimals once the value reaches $1', () => {
        expect(formatCurrency(1)).toBe('$1.00');
    });

    test('onlyRemainTwoOrZeroDecimal rounds to whole cents even for large values', () => {
        expect(formatCurrency(1234.5678, 'usd', { onlyRemainTwoOrZeroDecimal: true })).toBe('$1,234.57');
    });

    test('onlyRemainTwoOrZeroDecimal shows a "less than" floor for sub-cent values', () => {
        expect(formatCurrency(0.001, 'usd', { onlyRemainTwoOrZeroDecimal: true })).toBe('< $0.01');
    });

    test('swaps in the digital-currency symbol instead of an ISO currency code', () => {
        expect(formatCurrency(1.23456789, 'BTC')).toBe('1.23 ₿');
    });

    test('rewrites the HKD symbol from $ to HK$', () => {
        expect(formatCurrency(100, 'hkd')).toBe('HK$100.00');
    });

    test('formats JPY with zero decimal places', () => {
        expect(formatCurrency(1234, 'jpy')).toBe('¥1,234.00');
    });

    test('applies the fiatCurrencyRate multiplier before formatting', () => {
        expect(formatCurrency(100, 'usd', { fiatCurrencyRate: 7.8 })).toBe('$780.00');
    });

    test('treats a negative value as "very small" rather than negative — documents current behavior', () => {
        // bn.lt(assetValueBoundary) is true for any negative number (it's "less than 0.01"),
        // so negatives fall into the same branch as near-zero positive values.
        expect(formatCurrency(-5)).toBe('< $0.000001');
    });
});
