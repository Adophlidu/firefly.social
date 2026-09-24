import { afterEach, describe, expect, it, vi } from 'vitest';

import { proxyPolymarketRequest } from '#/helpers/proxyPolymarketRequest.js';

const ROOT = 'https://data-api.polymarket.com';

function stubUpstream(headers: Record<string, string> = {}) {
    const fetchMock = vi.fn(async () => new Response('{"ok":true}', { status: 200, headers }));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
}

describe('proxyPolymarketRequest', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('reads through to the upstream path and query with GET only', async () => {
        const fetchMock = stubUpstream();
        const request = new Request('https://firefly.social/wallet-iframe/api/polymarket-data/value?user=0xabc', {
            method: 'POST',
            body: 'ignored',
        });

        await proxyPolymarketRequest(request, ROOT, 'value');

        const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
        expect(url.toString()).toBe(`${ROOT}/value?user=0xabc`);
        expect(init.method).toBe('GET');
        expect(init.body).toBeUndefined();
    });

    it('encodes each path segment so it cannot carry its own query or host', async () => {
        const fetchMock = stubUpstream();
        await proxyPolymarketRequest(new Request('https://firefly.social/x'), ROOT, 'events/slug/a b?x=1#y');
        const [url] = fetchMock.mock.calls[0] as unknown as [URL];
        expect(url.toString()).toBe(`${ROOT}/events/slug/a%20b%3Fx%3D1%23y`);
    });

    it('forwards only the accept header, never cookies or authorization', async () => {
        const fetchMock = stubUpstream();
        const request = new Request('https://firefly.social/x', {
            headers: {
                accept: 'text/plain',
                authorization: 'Bearer secret',
                cookie: 'session=abc',
                'x-custom': '1',
            },
        });

        await proxyPolymarketRequest(request, ROOT, 'value');

        const [, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
        const headers = new Headers(init.headers);
        expect(headers.get('accept')).toBe('text/plain');
        expect(headers.get('authorization')).toBeNull();
        expect(headers.get('cookie')).toBeNull();
        expect(headers.get('x-custom')).toBeNull();
    });

    it('strips upstream CORS grants and cookies from the reply', async () => {
        stubUpstream({
            'content-type': 'application/json',
            'access-control-allow-origin': '*',
            'set-cookie': 'cf=1',
        });

        const response = await proxyPolymarketRequest(new Request('https://firefly.social/x'), ROOT, 'value');

        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toBe('application/json');
        expect(response.headers.get('access-control-allow-origin')).toBeNull();
        expect(response.headers.get('set-cookie')).toBeNull();
        expect(response.headers.get('cache-control')).toBe('no-store');
        await expect(response.json()).resolves.toEqual({ ok: true });
    });
});
