import { describe, expect, it } from 'vitest';

import { getJwtExpiresAt } from '#/helpers/getJwtExpiresAt.js';

function createJwt(payload: Record<string, unknown>) {
    const encode = (value: unknown) =>
        btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `${encode({ alg: 'ES256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

describe('getJwtExpiresAt', () => {
    it('returns the exp claim in milliseconds', () => {
        expect(getJwtExpiresAt(createJwt({ exp: 1_792_000_000 }))).toBe(1_792_000_000_000);
    });

    it('decodes base64url payloads', () => {
        // This payload's base64 form contains `+` and `/`, which base64url writes as `-` and `_`.
        expect(getJwtExpiresAt(createJwt({ exp: 1_792_000_000, sub: '~~~???>>>' }))).toBe(1_792_000_000_000);
    });

    it('returns 0 when the token has no exp claim', () => {
        expect(getJwtExpiresAt(createJwt({ sub: '0x1' }))).toBe(0);
    });

    it('returns 0 for malformed tokens', () => {
        expect(getJwtExpiresAt('')).toBe(0);
        expect(getJwtExpiresAt('not-a-jwt')).toBe(0);
        expect(getJwtExpiresAt('a.%%%.c')).toBe(0);
    });
});
