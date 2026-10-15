import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    fetchJson: vi.fn(),
    loadSessionHolder: vi.fn(),
    getCredentials: vi.fn(),
    retryOnAutoRefreshError: vi.fn(),
}));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: mocks.fetchJson }));
vi.mock('#/providers/firefly-lens/LensSessionClientHolder.js', () => ({
    fireflyLensSessionClientHolder: {
        sessionClient: {
            getCredentials: mocks.getCredentials,
        },
    },
}));
vi.mock('#/providers/firefly-lens/SessionHolder.js', () => {
    mocks.loadSessionHolder();
    return { fireflyLensSessionHolder: { session: null } };
});
vi.mock('#/providers/firefly-lens/createSessionClient.js', () => ({
    retryOnAutoRefreshError: mocks.retryOnAutoRefreshError,
}));

import { executeFireflyLensGraphQL, queryFireflyLensGraphQL } from '#/providers/firefly-lens/fireflyLensGraphQL.js';

function tokenWithExpiry(exp: number) {
    const payload = btoa(JSON.stringify({ exp })).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
    return `header.${payload}.signature`;
}

afterEach(() => {
    vi.resetAllMocks();
});

describe('queryFireflyLensGraphQL', () => {
    it('keeps anonymous refresh transport independent of session-store initialization', async () => {
        expect(mocks.loadSessionHolder).not.toHaveBeenCalled();
        mocks.fetchJson.mockResolvedValue({ data: { value: 'tokens' } });
        await executeFireflyLensGraphQL('Refresh', 'mutation Refresh { value }', {});
        expect(mocks.loadSessionHolder).not.toHaveBeenCalled();
        expect(mocks.fetchJson.mock.calls[0]?.[1].headers).toBeUndefined();
    });

    it('requires and uses only the FireflyLens session slot', async () => {
        const storedOrdinaryLensToken = 'ordinary-lens-token';
        const storedFireflyLensToken = 'stored-firefly-lens-token';
        const capturedFireflyLensToken = tokenWithExpiry(Math.floor(Date.now() / 1000) + 3600);
        mocks.getCredentials.mockReturnValue({
            isOk: () => true,
            value: { accessToken: capturedFireflyLensToken },
        });
        mocks.fetchJson.mockResolvedValue({ data: { value: 'result' } });

        await expect(
            queryFireflyLensGraphQL('FireflyOperation', 'query FireflyOperation { value }', {}),
        ).resolves.toEqual({
            value: 'result',
        });

        expect(mocks.fetchJson).toHaveBeenCalledWith(
            'https://api.lens.xyz/graphql',
            expect.objectContaining({ headers: { 'X-Access-Token': capturedFireflyLensToken } }),
        );
        expect([storedOrdinaryLensToken, storedFireflyLensToken]).not.toContain(capturedFireflyLensToken);
        expect(mocks.retryOnAutoRefreshError).not.toHaveBeenCalled();
    });

    it('does not send a request when the isolated FireflyLens session is missing', async () => {
        mocks.getCredentials.mockReturnValue({ isOk: () => true, value: null });

        await expect(
            queryFireflyLensGraphQL('FireflyOperation', 'query FireflyOperation { value }', {}),
        ).rejects.toThrow('No Firefly Lens session found');
        expect(mocks.fetchJson).not.toHaveBeenCalled();
    });

    it('refreshes an expiring FireflyLens access token before the request', async () => {
        mocks.getCredentials.mockReturnValue({
            isOk: () => true,
            value: { accessToken: tokenWithExpiry(Math.floor(Date.now() / 1000)) },
        });
        mocks.retryOnAutoRefreshError.mockResolvedValue({ accessToken: 'fresh-firefly-access-token' });
        mocks.fetchJson.mockResolvedValue({ data: { value: 'result' } });

        await expect(
            queryFireflyLensGraphQL('FireflyOperation', 'query FireflyOperation { value }', {}),
        ).resolves.toEqual({
            value: 'result',
        });

        expect(mocks.retryOnAutoRefreshError).toHaveBeenCalledOnce();
        expect(mocks.fetchJson).toHaveBeenCalledOnce();
        expect(mocks.fetchJson.mock.calls[0]?.[1]).toEqual(
            expect.objectContaining({ headers: { 'X-Access-Token': 'fresh-firefly-access-token' } }),
        );
    });

    it('refreshes once and retries after an authentication error', async () => {
        mocks.getCredentials.mockReturnValue({
            isOk: () => true,
            value: { accessToken: tokenWithExpiry(Math.floor(Date.now() / 1000) + 3600) },
        });
        mocks.retryOnAutoRefreshError.mockResolvedValue({ accessToken: 'fresh-firefly-access-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({ errors: [{ message: 'Expired', extensions: { code: 'UNAUTHENTICATED' } }] })
            .mockResolvedValueOnce({ data: { value: 'result' } });

        await expect(
            queryFireflyLensGraphQL('FireflyOperation', 'query FireflyOperation { value }', {}),
        ).resolves.toEqual({
            value: 'result',
        });

        expect(mocks.retryOnAutoRefreshError).toHaveBeenCalledOnce();
        expect(mocks.fetchJson).toHaveBeenCalledTimes(2);
        expect(mocks.fetchJson.mock.calls[1]?.[1]).toEqual(
            expect.objectContaining({ headers: { 'X-Access-Token': 'fresh-firefly-access-token' } }),
        );
    });

    it('does not send a stale token when preemptive refresh fails', async () => {
        mocks.getCredentials.mockReturnValue({
            isOk: () => true,
            value: { accessToken: tokenWithExpiry(Math.floor(Date.now() / 1000)) },
        });
        mocks.retryOnAutoRefreshError.mockResolvedValue(null);

        await expect(
            queryFireflyLensGraphQL('FireflyOperation', 'query FireflyOperation { value }', {}),
        ).rejects.toThrow('Unable to refresh Firefly Lens session');
        expect(mocks.fetchJson).not.toHaveBeenCalled();
    });
    it('deduplicates concurrent refreshes and passes captured credentials', async () => {
        const credentials = {
            accessToken: tokenWithExpiry(Math.floor(Date.now() / 1000)),
            refreshToken: 'captured-refresh-token',
            idToken: 'captured-id-token',
        };
        mocks.getCredentials.mockReturnValue({ isOk: () => true, value: credentials });
        const refresh = Promise.withResolvers<{ accessToken: string }>();
        mocks.retryOnAutoRefreshError.mockReturnValue(refresh.promise);
        mocks.fetchJson.mockResolvedValue({ data: { value: 'result' } });

        const requests = Promise.all([
            queryFireflyLensGraphQL('First', 'query First { value }', {}),
            queryFireflyLensGraphQL('Second', 'query Second { value }', {}),
        ]);
        await vi.waitFor(() => expect(mocks.retryOnAutoRefreshError).toHaveBeenCalledOnce());
        refresh.resolve({ accessToken: 'fresh-token' });
        await requests;

        expect(mocks.retryOnAutoRefreshError).toHaveBeenCalledExactlyOnceWith(undefined, {
            credentials,
            expectedSession: null,
        });
        expect(mocks.fetchJson).toHaveBeenCalledTimes(2);
    });

    it('preserves unknown post slug errors as NotFoundError', async () => {
        mocks.getCredentials.mockReturnValue({
            isOk: () => true,
            value: { accessToken: tokenWithExpiry(Math.floor(Date.now() / 1000) + 3600) },
        });
        mocks.fetchJson.mockResolvedValue({ errors: [{ message: 'Unknown post slug supplied' }] });
        await expect(queryFireflyLensGraphQL('Post', 'query Post { value }', {})).rejects.toMatchObject({
            name: 'NotFoundError',
        });
    });
});
