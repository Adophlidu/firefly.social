import { describe, expect, test } from 'vitest';

import { formatTokenUSDConditional } from '../formatTokenUSDConditional';

describe('formatTokenUSDConditional', () => {
    test('returns $0 for zero or NaN', () => {
        expect(formatTokenUSDConditional(0)).toBe('$0');
        expect(formatTokenUSDConditional('not-a-number')).toBe('$0');
    });

    test('rounds down when amount < 1', () => {
        expect(formatTokenUSDConditional(0.997)).toBe('$0.99');
    });

    test('rounds up when amount >= 1', () => {
        expect(formatTokenUSDConditional(1.003)).toBe('$1.01');
    });

    test('accepts a BigNumber instance', () => {
        expect(formatTokenUSDConditional(1.5)).toBe('$1.50');
    });
});
