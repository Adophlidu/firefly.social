import { describe, expect, it } from 'vitest';

import { fingerprintToken } from '#/fingerprintToken.js';

const JWT = 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJhY2NvdW50X2lkIjoiZTY1ZCJ9.c2lnbmF0dXJl';

describe('fingerprintToken', () => {
    it('never contains the token itself', () => {
        const fingerprint = fingerprintToken(JWT);
        expect(fingerprint).toMatch(/^fp:[0-9a-f]{8}$/);
        expect(fingerprint).not.toContain('eyJ');
    });

    it('is stable for the same token and changes with the token', () => {
        expect(fingerprintToken(JWT)).toBe(fingerprintToken(JWT));
        expect(fingerprintToken(JWT)).not.toBe(fingerprintToken(`${JWT}x`));
    });

    it('passes null and undefined through', () => {
        expect(fingerprintToken(null)).toBeNull();
        expect(fingerprintToken(undefined)).toBeUndefined();
    });
});
