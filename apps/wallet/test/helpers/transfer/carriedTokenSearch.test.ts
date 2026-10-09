import { describe, expect, it } from 'vitest';

import { carryTransferTokenSearch } from '#/helpers/transfer/carriedTokenSearch.js';

describe('carryTransferTokenSearch', () => {
    it('carries a resolved tokens-account token so the From pill survives a To switch', () => {
        expect(carryTransferTokenSearch('tokens', '0xabc', 42161)).toEqual({ address: '0xabc', chainId: 42161 });
    });

    it('carries nothing while the token is still resolving', () => {
        expect(carryTransferTokenSearch('tokens', undefined, undefined)).toEqual({});
        expect(carryTransferTokenSearch('tokens', '0xabc', undefined)).toEqual({});
    });

    it('carries nothing from the whitelisted accounts — their token is derived, not picked', () => {
        expect(carryTransferTokenSearch('predictions', '0xabc', 137)).toEqual({});
        expect(carryTransferTokenSearch('perps', '0xabc', 42161)).toEqual({});
    });
});
