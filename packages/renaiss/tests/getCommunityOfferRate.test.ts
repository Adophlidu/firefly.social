import { describe, expect, test } from 'vitest';

import { getCommunityOfferRate } from '#/getCommunityOfferRate.js';

describe('getCommunityOfferRate', () => {
    test('divides the instant price (18-dec USDT) by the BBBV (cents)', () => {
        expect(
            getCommunityOfferRate({ buybackAmountInUsdt: '17000000000000000000', buybackBaseValueInUsd: '2000' }),
        ).toBe(0.85);
    });

    test('rounds to four decimals', () => {
        expect(
            getCommunityOfferRate({ buybackAmountInUsdt: '10000000000000000000', buybackBaseValueInUsd: '3000' }),
        ).toBe(0.3333);
    });

    test.each([
        [{ buybackAmountInUsdt: '17000000000000000000', buybackBaseValueInUsd: null }],
        [{ buybackAmountInUsdt: '17000000000000000000', buybackBaseValueInUsd: '0' }],
        [{ buybackAmountInUsdt: '', buybackBaseValueInUsd: '2000' }],
        [null],
        [undefined],
    ])('returns null for %j', (offer) => {
        expect(getCommunityOfferRate(offer)).toBeNull();
    });
});
