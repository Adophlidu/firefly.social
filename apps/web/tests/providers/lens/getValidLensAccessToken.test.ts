import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SessionExpiredError } from '#/constants/error.js';
import { getValidLensAccessToken } from '#/providers/lens/getValidLensAccessToken.js';

const mocks = vi.hoisted(() => ({
    getCredentials: vi.fn(),
    refreshLensAccessToken: vi.fn(),
}));

vi.mock('#/providers/lens/lensGraphQL.js', () => ({
    refreshLensAccessToken: mocks.refreshLensAccessToken,
}));
vi.mock('#/providers/lens/LensSessionClientHolder.js', () => ({
    lensSessionClientHolder: { sessionClient: { getCredentials: mocks.getCredentials } },
}));

const NOW = 1_792_000_000_000;

function createJwt(expMs: number) {
    const encode = (value: unknown) => btoa(JSON.stringify(value));
    return `${encode({ alg: 'ES256' })}.${encode({ exp: expMs / 1000 })}.signature`;
}

function mockStoredToken(accessToken: string | null) {
    mocks.getCredentials.mockReturnValue({
        isOk: () => true,
        value: accessToken ? { accessToken, idToken: 'id', refreshToken: 'refresh' } : null,
    });
}

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
});

afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
});

describe('getValidLensAccessToken', () => {
    it('returns the stored token while it is still valid', async () => {
        const token = createJwt(NOW + 5 * 60 * 1000);
        mockStoredToken(token);

        await expect(getValidLensAccessToken()).resolves.toBe(token);
        expect(mocks.refreshLensAccessToken).not.toHaveBeenCalled();
    });

    it('refreshes an expired token', async () => {
        mockStoredToken(createJwt(NOW - 60 * 1000));
        mocks.refreshLensAccessToken.mockResolvedValue({ accessToken: 'fresh', idToken: 'id', refreshToken: 'r' });

        await expect(getValidLensAccessToken()).resolves.toBe('fresh');
        expect(mocks.refreshLensAccessToken).toHaveBeenCalledTimes(1);
    });

    it('refreshes a token that expires within the margin', async () => {
        mockStoredToken(createJwt(NOW + 30 * 1000));
        mocks.refreshLensAccessToken.mockResolvedValue({ accessToken: 'fresh', idToken: 'id', refreshToken: 'r' });

        await expect(getValidLensAccessToken()).resolves.toBe('fresh');
    });

    it('keeps a token whose expiry cannot be read', async () => {
        mockStoredToken('opaque-token');

        await expect(getValidLensAccessToken()).resolves.toBe('opaque-token');
        expect(mocks.refreshLensAccessToken).not.toHaveBeenCalled();
    });

    it('throws a session expired error when the refresh fails', async () => {
        mockStoredToken(createJwt(NOW - 60 * 1000));
        mocks.refreshLensAccessToken.mockResolvedValue(null);

        await expect(getValidLensAccessToken()).rejects.toBeInstanceOf(SessionExpiredError);
    });

    it('throws when there is no stored token', async () => {
        mockStoredToken(null);

        await expect(getValidLensAccessToken()).rejects.toThrow('No lens access token.');
    });
});
