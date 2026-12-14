import { describe, expect, test } from 'vitest';

import { getBuybackOfferKey } from '#/getBuybackOfferKey.js';

describe('getBuybackOfferKey', () => {
    test('prefers checkoutId, then settlementId, then tokenId', () => {
        expect(getBuybackOfferKey({ tokenId: '9', checkoutId: 'c', settlementId: 's' })).toBe('c');
        expect(getBuybackOfferKey({ tokenId: '9', checkoutId: null, settlementId: 's' })).toBe('s');
        expect(getBuybackOfferKey({ tokenId: '9' })).toBe('9');
    });
});
