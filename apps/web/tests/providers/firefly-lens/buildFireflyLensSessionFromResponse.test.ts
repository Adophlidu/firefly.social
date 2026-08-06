import { describe, expect, test } from 'vitest';

import { buildFireflyLensSessionFromResponse } from '#/providers/firefly-lens/buildFireflyLensSessionFromResponse.js';
import { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import type { LensAccountV2StatusResponse } from '#/providers/types/Firefly.js';

const baseRecord: LensAccountV2StatusResponse = {
    id: '1',
    account_id: 'account-1',
    wallet: '0xwallet',
    wallet_id: 'wallet-1',
    status: 'success',
    username: 'ff-123',
    name: 'ff-123',
    bio: null,
    avatar: null,
    lens_account: '0xlensaccount',
    metadata_uri: null,
    tx_hash: null,
    error_message: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
};

describe('buildFireflyLensSessionFromResponse', () => {
    test('builds a session when the record carries a full token triplet', () => {
        const session = buildFireflyLensSessionFromResponse({
            ...baseRecord,
            lens_access_token: 'access',
            lens_id_token: 'id',
            lens_refresh_token: 'refresh',
        });

        expect(session).toBeInstanceOf(FireflyLensSession);
        expect(session?.profileId).toBe('0xlensaccount');
        expect(session?.token).toBe('access');
        expect(session?.identityToken).toBe('id');
        expect(session?.refreshToken).toBe('refresh');
        expect(session?.address).toBe('0xlensaccount');
    });

    test('returns null when lens_account is missing (no account created yet)', () => {
        expect(
            buildFireflyLensSessionFromResponse({
                ...baseRecord,
                lens_account: null,
                lens_access_token: 'access',
                lens_id_token: 'id',
                lens_refresh_token: 'refresh',
            }),
        ).toBeNull();
    });

    test('returns null when the token triplet is incomplete (backend credential refresh failed)', () => {
        expect(buildFireflyLensSessionFromResponse(baseRecord)).toBeNull();
        expect(buildFireflyLensSessionFromResponse({ ...baseRecord, lens_access_token: 'access' })).toBeNull();
    });
});
