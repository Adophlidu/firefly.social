import { describe, expect, it } from 'vitest';

import { formatOrderExpirationEt, resolveOpenOrderExpiresAt } from '#/helpers/prediction/formatOrderExpirationEt.js';

describe('formatOrderExpirationEt', () => {
    it('formats an ET midnight in en', () => {
        // Aug 13, 2026 00:00 EDT = 04:00 UTC
        const midnightEt = Date.UTC(2026, 7, 13, 4, 0, 0) / 1000;
        expect(formatOrderExpirationEt(midnightEt, 'en')).toBe('Aug 13, 12:00 AM');
    });

    it('formats an EST midnight after the DST fall-back', () => {
        // Nov 15, 2026 00:00 EST = 05:00 UTC
        const midnightEst = Date.UTC(2026, 10, 15, 5, 0, 0) / 1000;
        expect(formatOrderExpirationEt(midnightEst, 'en')).toBe('Nov 15, 12:00 AM');
    });

    it('never renders a timezone name — callers append the literal " ET"', () => {
        const midnightEt = Date.UTC(2026, 7, 13, 4, 0, 0) / 1000;
        expect(formatOrderExpirationEt(midnightEt, 'en')).not.toMatch(/EDT|EST/);
    });
});

describe('resolveOpenOrderExpiresAt', () => {
    it('prefers the backend-enriched expires_at', () => {
        expect(resolveOpenOrderExpiresAt({ expires_at: 1_755_086_400, expiration: '0' })).toBe(1_755_086_400);
    });

    it('falls back to a positive CLOB expiration', () => {
        expect(resolveOpenOrderExpiresAt({ expiration: '1755086400' })).toBe(1_755_086_400);
    });

    it('treats GTC expiration 0 as no expiry', () => {
        expect(resolveOpenOrderExpiresAt({ expiration: '0' })).toBeUndefined();
    });

    it('ignores a non-numeric CLOB expiration', () => {
        expect(resolveOpenOrderExpiresAt({ expiration: '' })).toBeUndefined();
        expect(resolveOpenOrderExpiresAt({})).toBeUndefined();
    });
});
