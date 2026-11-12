import { describe, expect, it } from 'vitest';

import { decodeGoogleIdToken } from '#/helpers/decodeGoogleIdToken.js';

function createJwt(payload: Record<string, unknown>) {
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    const body = btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
    return `eyJhbGciOiJSUzI1NiJ9.${body}.signature`;
}

describe('decodeGoogleIdToken', () => {
    it('reads the claims Firefly needs', () => {
        const token = createJwt({
            sub: '1234567890',
            iat: 1_792_000_000,
            exp: 1_792_003_600,
            email: 'someone@example.com',
            picture: 'https://example.com/photo.png',
            aud: 'client-id',
        });

        expect(decodeGoogleIdToken(token)).toEqual({
            sub: '1234567890',
            iat: 1_792_000_000,
            exp: 1_792_003_600,
            email: 'someone@example.com',
            picture: 'https://example.com/photo.png',
        });
    });

    it('decodes base64url payloads with UTF-8 text', () => {
        // `~~~???>>>` makes the base64 form contain `+` and `/`; the name is multi-byte UTF-8.
        const token = createJwt({ sub: '~~~???>>>', iat: 1, exp: 2, name: '火狐 用户' });

        expect(decodeGoogleIdToken(token)?.sub).toBe('~~~???>>>');
    });

    it('leaves out optional claims of the wrong type', () => {
        const token = createJwt({ sub: '1', iat: 1, exp: 2, email: 42 });

        expect(decodeGoogleIdToken(token)).toEqual({ sub: '1', iat: 1, exp: 2, email: undefined, picture: undefined });
    });

    it('returns null for malformed tokens', () => {
        expect(decodeGoogleIdToken('')).toBeNull();
        expect(decodeGoogleIdToken('header-only')).toBeNull();
        expect(decodeGoogleIdToken('a.!!!.c')).toBeNull();
        expect(decodeGoogleIdToken(createJwt({ iat: 1, exp: 2 }))).toBeNull();
        expect(decodeGoogleIdToken(createJwt({ sub: '1', exp: 2 }))).toBeNull();
    });
});
