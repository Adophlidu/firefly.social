/// @vitest-environment jsdom

import { afterEach, describe, expect, test } from 'vitest';

import { LENS_STORAGE_KEY, readLensIdentityFromStorage, readLensTokenForAccount } from '#/lib/lensSession.js';

/**
 * Reproduces `LensSession.serialize()` from apps/web/src/providers/lens/Session.ts, whose base64
 * body comes from `BaseSession.serialize()` in apps/web/src/providers/base/Session.ts. If apps/web
 * ever changes that wire format, this fixture stops matching the reader and the suite fails here —
 * rather than the DM app silently deciding every user is signed out.
 */
function serializeLensSession({
    profileId = 'lens/alice',
    token = 'access-token',
    createdAt = 1_700_000_000_000,
    expiresAt = 1_700_003_600_000,
    refreshToken = 'refresh-token',
    address = '0xAbC0000000000000000000000000000000000001',
    identityToken = 'identity-token',
} = {}) {
    const body = JSON.stringify({ type: 'Lens', token, profileId: `${profileId}`, createdAt, expiresAt });
    return `Lens:${btoa(body)}:${refreshToken}:${address}:${identityToken}`;
}

function persist(session: string | null, currentProfile: unknown = null) {
    localStorage.setItem(
        LENS_STORAGE_KEY,
        JSON.stringify({
            state: { accounts: [], currentProfile, currentProfileSession: session, status: 'idle' },
            version: 0,
        }),
    );
}

afterEach(() => {
    localStorage.clear();
});

describe('readLensIdentityFromStorage', () => {
    test('reads the account, profile id and token out of the serialized session', () => {
        persist(serializeLensSession(), { handle: 'alice.lens', displayName: 'Alice', pfp: 'https://cdn/a.png' });

        expect(readLensIdentityFromStorage()).toEqual({
            account: '0xAbC0000000000000000000000000000000000001',
            profileId: 'lens/alice',
            token: 'access-token',
            profile: { handle: 'alice.lens', displayName: 'Alice', pfp: 'https://cdn/a.png' },
        });
    });

    test('survives a session with no refresh or identity token', () => {
        persist(serializeLensSession({ refreshToken: '', identityToken: '' }));

        expect(readLensIdentityFromStorage()?.token).toBe('access-token');
    });

    test('reads no identity when signed out, when the entry is missing, or when it is unreadable', () => {
        expect(readLensIdentityFromStorage()).toBeNull();

        persist(null);
        expect(readLensIdentityFromStorage()).toBeNull();

        localStorage.setItem(LENS_STORAGE_KEY, 'not json');
        expect(readLensIdentityFromStorage()).toBeNull();

        persist('Lens:@@not-base64@@:r:0x1:i');
        expect(readLensIdentityFromStorage()).toBeNull();
    });

    test('ignores a session of another type', () => {
        persist(serializeLensSession().replace(/^Lens:/, 'Farcaster:'));

        expect(readLensIdentityFromStorage()).toBeNull();
    });
});

describe('readLensTokenForAccount', () => {
    test('serves the token for the matching account, case-insensitively', () => {
        persist(serializeLensSession());

        expect(readLensTokenForAccount('0xabc0000000000000000000000000000000000001')).toBe('access-token');
    });

    test('refuses a token belonging to another account, so a stale query cannot reuse it', () => {
        persist(serializeLensSession());

        expect(readLensTokenForAccount('0x0000000000000000000000000000000000000999')).toBeNull();
    });
});
