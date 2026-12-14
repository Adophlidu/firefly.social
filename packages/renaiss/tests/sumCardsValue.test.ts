import { describe, expect, test } from 'vitest';

import { sumCardsValue } from '#/sumCardsValue.js';

describe('sumCardsValue', () => {
    test('adds the BBBV of owned cards and offers, in dollars', () => {
        const { value, offerCount } = sumCardsValue(
            [
                { tokenId: '1', buybackBaseValueInUsd: '2000' },
                { tokenId: '2', buybackBaseValueInUsd: null },
            ],
            [{ tokenId: '3', buybackBaseValueInUsd: '550' }],
        );

        expect(value.toFixed()).toBe('25.5');
        expect(offerCount).toBe(1);
    });

    test('dedupes offers by tokenId against owned cards and each other', () => {
        const { value, offerCount } = sumCardsValue(
            [{ tokenId: '1', buybackBaseValueInUsd: '1000' }],
            [
                { tokenId: '1', buybackBaseValueInUsd: '1000' },
                { tokenId: '2', buybackBaseValueInUsd: '300' },
                { tokenId: '2', buybackBaseValueInUsd: '300' },
            ],
        );

        expect(value.toFixed()).toBe('13');
        expect(offerCount).toBe(1);
    });

    test('is zero for no cards', () => {
        expect(sumCardsValue([], []).value.toFixed()).toBe('0');
    });
});
