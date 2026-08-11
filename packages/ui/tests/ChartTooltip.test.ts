import { describe, expect, it } from 'vitest';

import { toFixedTrimmed } from '#/ChartTooltip.js';

describe('toFixedTrimmed', () => {
    it('returns "0" for NaN', () => {
        expect(toFixedTrimmed(Number.NaN, 2)).toBe('0');
    });

    it('drops the decimal point entirely when every decimal digit is zero', () => {
        expect(toFixedTrimmed(5, 2)).toBe('5');
    });

    it('trims trailing zeros but keeps significant decimal digits', () => {
        expect(toFixedTrimmed(1.5, 2)).toBe('1.5');
    });

    it('keeps all digits when there are no trailing zeros to trim', () => {
        expect(toFixedTrimmed(1.23, 2)).toBe('1.23');
    });

    it('rounds to the requested precision before trimming', () => {
        expect(toFixedTrimmed(1.239, 2)).toBe('1.24');
    });

    it('returns the integer as-is when fixed is 0', () => {
        expect(toFixedTrimmed(42.6, 0)).toBe('43');
    });
});
