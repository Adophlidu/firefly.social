import { describe, expect, it } from 'vitest';

import { isTokenPerpsMarket } from '#/helpers/perps/isTokenPerpsMarket.js';

describe('isTokenPerpsMarket', () => {
    const bitcoin = { id: 'bitcoin', rank: 1, price: 61_500 };

    it('accepts a ranked CoinGecko token whose price agrees with the market', () => {
        expect(isTokenPerpsMarket(bitcoin, 61_480)).toBe(true);
    });

    it('rejects a same-symbol token trading at another price', () => {
        expect(isTokenPerpsMarket({ id: 'fake-btc', rank: 420, price: 0.0003 }, 61_480)).toBe(false);
    });

    it('rejects a token without a CoinGecko id, without a rank or ranked too low', () => {
        expect(isTokenPerpsMarket({ ...bitcoin, id: null }, 61_480)).toBe(false);
        expect(isTokenPerpsMarket({ ...bitcoin, rank: null }, 61_480)).toBe(false);
        expect(isTokenPerpsMarket({ ...bitcoin, rank: 501 }, 61_480)).toBe(false);
    });

    it('rejects when either price is missing', () => {
        expect(isTokenPerpsMarket({ ...bitcoin, price: undefined }, 61_480)).toBe(false);
        expect(isTokenPerpsMarket(bitcoin, undefined)).toBe(false);
    });
});
