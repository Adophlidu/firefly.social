import { describe, expect, test } from 'vitest';

import { centsToUsd, formatUsd, formatUsdCents, formatUsdCentsWhole } from '#/formatUsdCents.js';

describe('formatUsdCents', () => {
    test.each([
        ['3100', '$31'],
        ['6385', '$63.85'],
        ['6390', '$63.9'],
        ['190000', '$1,900'],
        ['123456789', '$1,234,567.89'],
        ['0', '$0'],
        [4700, '$47'],
    ])('%s -> %s', (cents, expected) => {
        expect(formatUsdCents(cents)).toBe(expected);
    });

    test.each([null, undefined, '', 'NO-ASK-PRICE'])('%s -> $--', (cents) => {
        expect(formatUsdCents(cents)).toBe('$--');
    });

    test('rounds to two decimals without float drift', () => {
        expect(formatUsd('0.105')).toBe('$0.11');
        expect(formatUsd('1234.5')).toBe('$1,234.5');
    });

    test('centsToUsd keeps precision', () => {
        expect(centsToUsd('4949')?.toFixed()).toBe('49.49');
        expect(centsToUsd(null)).toBeNull();
    });
});

describe('formatUsdCentsWhole', () => {
    test.each([
        ['157648', '$1,576'],
        ['193308', '$1,933'],
        ['58199', '$581'],
        ['100', '$1'],
        ['85', '$0.85'],
        ['99', '$0.99'],
        ['0', '$0'],
    ])('%s -> %s', (cents, expected) => {
        expect(formatUsdCentsWhole(cents)).toBe(expected);
    });

    test('shows the placeholder without an amount', () => {
        expect(formatUsdCentsWhole(null)).toBe('$--');
    });
});
