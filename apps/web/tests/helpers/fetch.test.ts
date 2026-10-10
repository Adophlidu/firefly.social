import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const runtime = vi.hoisted(() => ({ isServer: true }));
const envState = vi.hoisted(() => ({
    external: { NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE: 'disabled' },
    internal: { FIREFLY_DEV_KEY: 'server-key' },
}));

vi.mock('@tanstack/react-query', () => ({
    get isServer() {
        return runtime.isServer;
    },
}));
vi.mock('@dimensiondev/envs/web', () => ({ SITE_URL: 'https://firefly.social', envs: envState }));
vi.mock('#/libs/Logger.js', () => ({ logger: { warn: vi.fn() } }));
vi.mock('#/constants/error.js', () => ({ FetchError: { from: vi.fn() } }));

describe.each([true, false])('fetch with isServer=%s', (isServer) => {
    const originalFetch = vi.fn<typeof globalThis.fetch>();
    const patchedFetch = vi.fn<typeof globalThis.fetch>();
    let fetchJson: typeof import('#/helpers/fetchJson.js').fetchJson;

    beforeEach(async () => {
        vi.resetModules();
        runtime.isServer = isServer;
        originalFetch.mockReset().mockImplementation(async () => Response.json({ source: 'original' }));
        patchedFetch.mockReset().mockImplementation(async () => Response.json({ source: 'patched' }));
        vi.stubGlobal('fetch', originalFetch);
        ({ fetchJson } = await import('#/helpers/fetchJson.js'));
        // Next installs its fetch wrapper after modules may have captured the original.
        vi.stubGlobal('fetch', patchedFetch);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.unstubAllEnvs();
        envState.external.NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE = 'disabled';
    });

    test.each([
        { url: 'https://api.firefly.land/v1/activity/list', options: undefined },
        { url: 'https://media.firefly.land/advertisement/config.json', options: undefined },
        { url: 'https://example.com/config.json', options: { forceStaticMedia: true } },
    ])('uses the correct fetch for $url', async ({ url, options }) => {
        const signal = new AbortController().signal;
        const next = { revalidate: 3600, tags: ['firefly-activity-list'] };

        await expect(fetchJson(url, { next, signal }, options)).resolves.toEqual({
            source: isServer ? 'patched' : 'original',
        });

        const expectedFetch = isServer ? patchedFetch : originalFetch;
        expect(expectedFetch).toHaveBeenCalledExactlyOnceWith(
            expect.anything(),
            expect.objectContaining({ next, signal }),
        );
        expect(isServer ? originalFetch : patchedFetch).not.toHaveBeenCalled();
    });

    test('wraps a fetch TypeError into a NetworkError carrying the request url', async () => {
        const rejection = new TypeError('Failed to fetch');
        originalFetch.mockImplementation(() => Promise.reject(rejection));
        patchedFetch.mockImplementation(() => Promise.reject(rejection));

        const url = 'https://api.firefly.land/v1/activity/list';
        const error = await fetchJson(url).then(
            () => {
                throw new Error('expected fetchJson to reject');
            },
            (e: unknown) => e,
        );
        // Assert by name/message: the workspace package resolves to a second
        // module instance under vitest, so `instanceof NetworkError` fails.
        expect((error as Error).name).toBe('NetworkError');
        expect((error as Error).message).toBe(`Failed to fetch ${url}: TypeError: Failed to fetch`);
    });

    test('resolves client-relative urls and strips query strings in the NetworkError message', async () => {
        vi.stubGlobal('location', { origin: 'https://firefly.social' });
        const rejection = new TypeError('Failed to fetch');
        originalFetch.mockImplementation(() => Promise.reject(rejection));
        patchedFetch.mockImplementation(() => Promise.reject(rejection));

        const error = await fetchJson('/api/twitter/login?token=secret-token').then(
            () => {
                throw new Error('expected fetchJson to reject');
            },
            (e: unknown) => e,
        );
        expect((error as Error).name).toBe('NetworkError');
        expect((error as Error).message).toBe(
            'Failed to fetch https://firefly.social/api/twitter/login: TypeError: Failed to fetch',
        );
    });

    test('preserves no-store and authorization for private requests', async () => {
        await fetchJson('https://api.firefly.land/private', {
            cache: 'no-store',
            headers: { Authorization: 'Bearer test-token' },
        });

        const expectedFetch = isServer ? patchedFetch : originalFetch;
        const init = expectedFetch.mock.calls[0]![1]!;
        expect(init.cache).toBe('no-store');
        expect(new Headers(init.headers).get('authorization')).toBe('Bearer test-token');
    });

    test('sends the Vercel bypass secret only to our own deployment', async () => {
        vi.stubEnv('VERCEL_AUTOMATION_BYPASS_SECRET', 'bypass-secret');
        const expectedFetch = isServer ? patchedFetch : originalFetch;

        await fetchJson('https://firefly.social/api/twitter/me');
        await fetchJson('https://api.firefly.land/v1/activity/list');
        await fetchJson('https://cdn.jsdelivr.net/npm/foo');

        const bypassHeaders = expectedFetch.mock.calls.map(([, init]) =>
            new Headers(init?.headers).get('x-vercel-protection-bypass'),
        );
        expect(bypassHeaders).toEqual([isServer ? 'bypass-secret' : null, null, null]);
    });

    test('sends the dev key to api-dev only, from the server env or the visitor session', async () => {
        envState.external.NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE = 'enabled';
        vi.stubGlobal('sessionStorage', { getItem: () => 'visitor-key', setItem: vi.fn() });
        const expectedFetch = isServer ? patchedFetch : originalFetch;

        await fetchJson('https://api-dev.firefly.land/v1/activity/list');
        await fetchJson('https://mask-network-dev.firefly.land/v1/calendar/crypto_event_list');
        await fetchJson('https://cdn.jsdelivr.net/npm/foo');

        const devKeyHeaders = expectedFetch.mock.calls.map(([, init]) =>
            new Headers(init?.headers).get('firefly_dev_key'),
        );
        expect(devKeyHeaders).toEqual([isServer ? 'server-key' : 'visitor-key', null, null]);
    });

    test('sends no dev key while the gate is off', async () => {
        vi.stubGlobal('sessionStorage', { getItem: () => 'visitor-key', setItem: vi.fn() });
        const expectedFetch = isServer ? patchedFetch : originalFetch;

        await fetchJson('https://api-dev.firefly.land/v1/activity/list');

        expect(new Headers(expectedFetch.mock.calls[0]![1]!.headers).get('firefly_dev_key')).toBeNull();
    });
});
