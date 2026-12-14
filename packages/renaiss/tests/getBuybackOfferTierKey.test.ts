import { describe, expect, test } from 'vitest';

import { getBuybackOfferTierKey } from '#/getBuybackOfferTierKey.js';

describe('getBuybackOfferTierKey', () => {
    test('is the offer key plus the tier expiry, so the next tier of the same offer gets a new key', () => {
        const base = { checkoutId: 'c1', settlementId: '0xs1', tokenId: '7' };
        expect(getBuybackOfferTierKey({ ...base, expiresAt: '2026-10-22T09:32:34Z' })).toBe('c1:2026-10-22T09:32:34Z');
        expect(getBuybackOfferTierKey({ ...base, expiresAt: '2026-10-22T09:34:34Z' })).toBe('c1:2026-10-22T09:34:34Z');
        expect(getBuybackOfferTierKey({ ...base, expiresAt: null })).toBe('c1:');
    });
});
