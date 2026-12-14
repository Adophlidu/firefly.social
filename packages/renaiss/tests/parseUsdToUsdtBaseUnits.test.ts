import { describe, expect, test } from 'vitest';

import { parseUsdToUsdtBaseUnits } from '#/parseUsdToUsdtBaseUnits.js';

describe('parseUsdToUsdtBaseUnits', () => {
    test('converts to 18-decimal base units without float error', () => {
        expect(parseUsdToUsdtBaseUnits('12.34')).toBe('12340000000000000000');
        expect(parseUsdToUsdtBaseUnits('0.1')).toBe('100000000000000000');
        expect(parseUsdToUsdtBaseUnits('1000000')).toBe('1000000000000000000000000');
        expect(parseUsdToUsdtBaseUnits(' 5 ')).toBe('5000000000000000000');
        expect(parseUsdToUsdtBaseUnits('.5')).toBe('500000000000000000');
        expect(parseUsdToUsdtBaseUnits('0')).toBe('0');
    });

    test('honours other decimals', () => {
        expect(parseUsdToUsdtBaseUnits('12.34', 6)).toBe('12340000');
    });

    test('rejects more than 2 decimals, negatives and non-numbers', () => {
        expect(() => parseUsdToUsdtBaseUnits('1.234')).toThrow(RangeError);
        expect(() => parseUsdToUsdtBaseUnits('-1')).toThrow(RangeError);
        expect(() => parseUsdToUsdtBaseUnits('')).toThrow(RangeError);
        expect(() => parseUsdToUsdtBaseUnits('1e3')).toThrow(RangeError);
        expect(() => parseUsdToUsdtBaseUnits('abc')).toThrow(RangeError);
    });
});
