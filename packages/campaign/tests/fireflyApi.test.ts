import { afterEach, describe, expect, it, vi } from 'vitest';

import { type CampaignTokenSource, createRequestFireflyApi, isUnauthorizedError } from '#/app/fireflyApi.js';

function authWith(token: string | null, refreshed: string | null = token) {
    return {
        getAccessToken: vi.fn(async () => token),
        refresh: vi.fn(async () => refreshed),
    } satisfies CampaignTokenSource;
}

function json(status: number, body: unknown) {
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('createRequestFireflyApi', () => {
    it('unwraps data and sends the bearer token and query', async () => {
        const fetchMock = vi.fn(async () => json(200, { code: 0, data: { ok: true } }));
        vi.stubGlobal('fetch', fetchMock);
        const request = createRequestFireflyApi(() => 'https://api.test', authWith('t1'));

        await expect(request('/v1/x', { query: { a: 1, b: undefined } })).resolves.toEqual({ ok: true });
        const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
        expect(url.toString()).toBe('https://api.test/v1/x?a=1');
        expect((init.headers as Record<string, string>).Authorization).toBe('Bearer t1');
    });

    it('throws Unauthorized when signed out and auth is required', async () => {
        vi.stubGlobal('fetch', vi.fn());
        const request = createRequestFireflyApi(() => 'https://api.test', authWith(null));
        await expect(request('/v1/x')).rejects.toThrow('Unauthorized');
    });

    it('sends no token for optional auth when signed out', async () => {
        const fetchMock = vi.fn(async () => json(200, { code: 0, data: 1 }));
        vi.stubGlobal('fetch', fetchMock);
        const request = createRequestFireflyApi(() => 'https://api.test', authWith(null));

        await expect(request('/v1/x', { auth: 'optional' })).resolves.toBe(1);
        const [, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
        expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
    });

    it('still sends an optional-auth request when the session cannot be read', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json(200, { code: 0, data: 'public' })),
        );
        const auth = authWith(null);
        auth.getAccessToken.mockRejectedValueOnce(new Error('storage blocked'));
        const request = createRequestFireflyApi(() => 'https://api.test', auth);

        await expect(request('/v1/x', { auth: 'optional' })).resolves.toBe('public');
    });

    it('rotates the token once on a 401 and retries', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(json(401, { code: 401, error: ['expired'] }))
            .mockResolvedValueOnce(json(200, { code: 0, data: 'ok' }));
        vi.stubGlobal('fetch', fetchMock);
        const auth = authWith('old', 'new');
        const request = createRequestFireflyApi(() => 'https://api.test', auth);

        await expect(request('/v1/x')).resolves.toBe('ok');
        expect(auth.refresh).toHaveBeenCalledTimes(1);
        const [, init] = fetchMock.mock.calls[1] as unknown as [URL, RequestInit];
        expect((init.headers as Record<string, string>).Authorization).toBe('Bearer new');
    });

    it('reports a 401 that survives the token refresh as unauthorized', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json(401, { code: 401, error: ['expired'] })),
        );
        const request = createRequestFireflyApi(() => 'https://api.test', authWith('old'));

        const error = await request('/v1/x').catch((reason: unknown) => reason);
        expect(isUnauthorizedError(error)).toBe(true);
        expect((error as Error).message).toBe('expired');
    });

    it('does not report other failures as unauthorized', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json(500, { code: 500, error: ['boom'] })),
        );
        const request = createRequestFireflyApi(() => 'https://api.test', authWith('t'));

        expect(isUnauthorizedError(await request('/v1/x').catch((reason: unknown) => reason))).toBe(false);
    });

    it('surfaces the backend error message', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json(400, { code: 400, error: ['bad input'] })),
        );
        const request = createRequestFireflyApi(() => 'https://api.test', authWith('t'));
        await expect(request('/v1/x')).rejects.toThrow('bad input');
    });
});
