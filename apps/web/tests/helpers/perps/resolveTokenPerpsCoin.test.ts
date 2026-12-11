import { describe, expect, it } from 'vitest';

import { resolveTokenPerpsCoin } from '#/helpers/perps/resolveTokenPerpsCoin.js';

describe('resolveTokenPerpsCoin', () => {
    it('maps a token quoted per 1,000 units to its k market', () => {
        expect(resolveTokenPerpsCoin('pepe')).toEqual({ coin: 'kPEPE', units: 1_000 });
        expect(resolveTokenPerpsCoin('SHIB')).toEqual({ coin: 'kSHIB', units: 1_000 });
    });

    it('uses the upper-cased symbol for every other token', () => {
        expect(resolveTokenPerpsCoin('eth')).toEqual({ coin: 'ETH', units: 1 });
        expect(resolveTokenPerpsCoin('W')).toEqual({ coin: 'W', units: 1 });
    });
});
