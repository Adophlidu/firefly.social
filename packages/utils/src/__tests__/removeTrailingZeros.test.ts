import { describe, expect, test } from 'vitest';

import { removeTrailingZeros } from '../removeTrailingZeros';

describe('removeTrailingZeros', () => {
    test('strips trailing zeros by default', () => {
        expect(removeTrailingZeros('1.00')).toBe('1');
        expect(removeTrailingZeros('1.10')).toBe('1.1');
        expect(removeTrailingZeros('1.500')).toBe('1.5');
    });

    test('pads to minFractionDigits for non-zero fractions', () => {
        expect(removeTrailingZeros('1.00', { minFractionDigits: 2 })).toBe('1');
        expect(removeTrailingZeros('1.10', { minFractionDigits: 2 })).toBe('1.10');
        expect(removeTrailingZeros('1.09', { minFractionDigits: 2 })).toBe('1.09');
        expect(removeTrailingZeros('1.500', { minFractionDigits: 2 })).toBe('1.50');
        expect(removeTrailingZeros('0.0034000', { minFractionDigits: 2 })).toBe('0.0034');
    });
});
