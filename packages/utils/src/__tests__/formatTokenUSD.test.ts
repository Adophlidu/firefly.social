import { describe, expect, test } from 'vitest';

import { formatTokenUSD } from '../formatTokenUSD';

describe('formatTokenUSD', () => {
    test('formats zero and falsy amounts as $0', () => {
        expect(formatTokenUSD(0)).toBe('$0');
        expect(formatTokenUSD('0')).toBe('$0');
        expect(formatTokenUSD('')).toBe('$0');
    });

    test('truncates (does not round) amounts >= 0.01 to 2 decimals with thousand separators', () => {
        expect(formatTokenUSD(1234.5678)).toBe('$1,234.56');
        expect(formatTokenUSD(1.005)).toBe('$1');
        expect(formatTokenUSD(1.5)).toBe('$1.50');
    });

    test('truncates amounts between 0.0001 and 0.01 to 4 decimals', () => {
        expect(formatTokenUSD(0.005678)).toBe('$0.0056');
    });

    test('shows <$0.0001 for very small amounts', () => {
        expect(formatTokenUSD(0.000012)).toBe('<$0.0001');
    });

    test('handles negative amounts with a leading minus sign', () => {
        expect(formatTokenUSD(-1.5)).toBe('-$1.50');
    });

    test('integerWhenGte1 drops decimals for amounts >= 1', () => {
        expect(formatTokenUSD(1234.5678, { integerWhenGte1: true })).toBe('$1,234');
        expect(formatTokenUSD(0.5678, { integerWhenGte1: true })).toBe('$0.56');
    });

    test('minDisplay shows <$X for amounts below the threshold', () => {
        expect(formatTokenUSD(0.5, { minDisplay: 1 })).toBe('<$1');
        expect(formatTokenUSD(1.5, { minDisplay: 1 })).toBe('$1.50');
    });
});
