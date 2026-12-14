import { describe, expect, test } from 'vitest';

import { formatUsdtBaseUnits, usdtBaseUnitsToUsd } from '#/formatUsdtBaseUnits.js';

describe('formatUsdtBaseUnits', () => {
    test.each([
        ['28000000000000000000', '$28'],
        ['66000000000000000000', '$66'],
        ['510000000000000000', '$0.51'],
        ['100512345678901234567', '$100.51'],
        ['1234000000000000000000', '$1,234'],
        ['0', '$0'],
    ])('%s -> %s', (value, expected) => {
        expect(formatUsdtBaseUnits(value)).toBe(expected);
    });

    test.each([null, undefined, 'NO-ASK-PRICE'])('%s -> $--', (value) => {
        expect(formatUsdtBaseUnits(value)).toBe('$--');
    });

    test('usdtBaseUnitsToUsd shifts 18 decimals exactly', () => {
        expect(usdtBaseUnitsToUsd('1')?.toFixed()).toBe('0.000000000000000001');
    });
});
