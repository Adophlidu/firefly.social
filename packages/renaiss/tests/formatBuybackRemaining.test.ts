import { describe, expect, test } from 'vitest';

import { formatBuybackRemaining } from '#/formatBuybackRemaining.js';

const MINUTE = 60_000;

describe('formatBuybackRemaining', () => {
    test('formats hours and zero-padded minutes', () => {
        expect(formatBuybackRemaining((21 * 60 + 30) * MINUTE)).toBe('21h:30m');
        expect(formatBuybackRemaining(65 * MINUTE)).toBe('1h:05m');
    });

    test('rounds minutes up so the last minute reads 0h:01m', () => {
        expect(formatBuybackRemaining(1)).toBe('0h:01m');
        expect(formatBuybackRemaining(59 * MINUTE + 1)).toBe('1h:00m');
    });

    test('reads 0h:00m at or past the deadline', () => {
        expect(formatBuybackRemaining(0)).toBe('0h:00m');
        expect(formatBuybackRemaining(-5 * MINUTE)).toBe('0h:00m');
    });
});
