import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { queryLensGraphQL, refreshLensAccessToken } from '#/providers/lens/lensGraphQL.js';

const mocks = vi.hoisted(() => ({
    retryOnAutoRefreshError: vi.fn(),
    fetchJson: vi.fn(),
    session: null as { token: string } | null,
}));

vi.mock('#/providers/lens/createLensSessionClient.js', () => ({
    retryOnAutoRefreshError: mocks.retryOnAutoRefreshError,
}));
vi.mock('#/helpers/fetchJson.js', () => ({
    fetchJson: mocks.fetchJson,
}));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({
    getSessionFromStorage: () => mocks.session,
}));

function createJwt(expMs: number, id: string) {
    const encode = (value: unknown) => btoa(JSON.stringify(value));
    return `${encode({ alg: 'ES256' })}.${encode({ exp: expMs / 1000, id })}.signature`;
}

function sentAccessTokens() {
    return mocks.fetchJson.mock.calls.map(
        ([, init]) => (init.headers as Record<string, string> | undefined)?.['X-Access-Token'],
    );
}

afterEach(() => {
    vi.clearAllMocks();
    mocks.session = null;
});

describe('refreshLensAccessToken', () => {
    it('shares one in-flight refresh between concurrent callers', async () => {
        let resolveRefresh: (value: { accessToken: string }) => void = () => {};
        mocks.retryOnAutoRefreshError.mockReturnValue(
            new Promise((resolve) => {
                resolveRefresh = resolve;
            }),
        );

        const first = refreshLensAccessToken();
        const second = refreshLensAccessToken();
        // The refresh starts after the lazy import resolves.
        await vi.waitFor(() => expect(mocks.retryOnAutoRefreshError).toHaveBeenCalled());
        resolveRefresh({ accessToken: 'fresh' });

        await expect(Promise.all([first, second])).resolves.toEqual([
            { accessToken: 'fresh' },
            { accessToken: 'fresh' },
        ]);
        expect(mocks.retryOnAutoRefreshError).toHaveBeenCalledTimes(1);
    });

    it('starts a new refresh once the previous one settled', async () => {
        mocks.retryOnAutoRefreshError.mockResolvedValueOnce({ accessToken: 'a' }).mockResolvedValueOnce(null);

        await expect(refreshLensAccessToken()).resolves.toEqual({ accessToken: 'a' });
        await expect(refreshLensAccessToken()).resolves.toBeNull();
        expect(mocks.retryOnAutoRefreshError).toHaveBeenCalledTimes(2);
    });
});

describe('queryLensGraphQL', () => {
    const query = () => queryLensGraphQL('Test', 'query Test { ok }', {});

    beforeEach(() => {
        mocks.fetchJson.mockResolvedValue({ data: { ok: true } });
    });

    it('sends a stored token that is still valid as is', async () => {
        const token = createJwt(Date.now() + 5 * 60 * 1000, 'valid');
        mocks.session = { token };

        await expect(query()).resolves.toEqual({ ok: true });
        expect(mocks.retryOnAutoRefreshError).not.toHaveBeenCalled();
        expect(sentAccessTokens()).toEqual([token]);
    });

    // Lens answers an expired token as anonymous without an UNAUTHENTICATED error, so the
    // error-driven refresh never runs: viewer fields such as group membership come back empty.
    it('refreshes an expired stored token before sending the query', async () => {
        mocks.session = { token: createJwt(Date.now() - 60 * 1000, 'expired') };
        mocks.retryOnAutoRefreshError.mockResolvedValue({ accessToken: 'fresh' });

        await expect(query()).resolves.toEqual({ ok: true });
        expect(mocks.retryOnAutoRefreshError).toHaveBeenCalledTimes(1);
        expect(sentAccessTokens()).toEqual(['fresh']);
    });

    it('refreshes a stored token that expires within the margin', async () => {
        mocks.session = { token: createJwt(Date.now() + 30 * 1000, 'expiring') };
        mocks.retryOnAutoRefreshError.mockResolvedValue({ accessToken: 'fresh' });

        await query();
        expect(sentAccessTokens()).toEqual(['fresh']);
    });

    it('does not retry the refresh on every query once it failed for the stored token', async () => {
        const token = createJwt(Date.now() - 60 * 1000, 'dead');
        mocks.session = { token };
        mocks.retryOnAutoRefreshError.mockResolvedValue(null);

        await query();
        await query();
        expect(mocks.retryOnAutoRefreshError).toHaveBeenCalledTimes(1);
        expect(sentAccessTokens()).toEqual([token, token]);
    });

    it('does not touch the stored session when called without it', async () => {
        mocks.session = { token: createJwt(Date.now() - 60 * 1000, 'unused') };

        await queryLensGraphQL('Test', 'query Test { ok }', {}, undefined, { withSession: false });
        expect(mocks.retryOnAutoRefreshError).not.toHaveBeenCalled();
        expect(sentAccessTokens()).toEqual([undefined]);
    });

    it('keeps the error-driven refresh as a fallback', async () => {
        mocks.session = { token: createJwt(Date.now() + 5 * 60 * 1000, 'revoked') };
        mocks.fetchJson
            .mockResolvedValueOnce({ errors: [{ message: 'denied', extensions: { code: 'UNAUTHENTICATED' } }] })
            .mockResolvedValueOnce({ data: { ok: true } });
        mocks.retryOnAutoRefreshError.mockResolvedValue({ accessToken: 'fresh' });

        await expect(query()).resolves.toEqual({ ok: true });
        expect(sentAccessTokens()).toEqual([mocks.session.token, 'fresh']);
    });
});
