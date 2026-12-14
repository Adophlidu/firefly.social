import { describe, expect, test } from 'vitest';

import { isBuybackOfferExpired } from '#/isBuybackOfferExpired.js';

const NOW = new Date('2026-09-28T12:00:00Z').getTime();

describe('isBuybackOfferExpired', () => {
    test('an offer past its expiresAt is expired', () => {
        expect(isBuybackOfferExpired({ expiresAt: '2026-09-28T11:59:59Z' }, NOW)).toBe(true);
        expect(isBuybackOfferExpired({ expiresAt: '2026-09-28T12:00:00Z' }, NOW)).toBe(true);
    });

    test('a future, missing or unparsable expiresAt is not expired', () => {
        expect(isBuybackOfferExpired({ expiresAt: '2026-09-28T12:00:01Z' }, NOW)).toBe(false);
        expect(isBuybackOfferExpired({ expiresAt: null }, NOW)).toBe(false);
        expect(isBuybackOfferExpired({}, NOW)).toBe(false);
        expect(isBuybackOfferExpired({ expiresAt: 'soon' }, NOW)).toBe(false);
    });
});
