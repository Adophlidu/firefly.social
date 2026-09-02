import { afterEach, describe, expect, it, vi } from 'vitest';

import app from '#/index.js';
import { GIF_CACHE_TTL, GIPHY_CACHE_TTL } from '#/provider.js';

const ENV = { GIPHY_API_KEY: 'test-key' };

interface UpstreamInit {
    cf?: { cacheEverything?: boolean; cacheTtlByStatus?: Record<string, number> };
}

function stubUpstream(body: unknown = { data: [] }) {
    // The parameters are declared so the spy's call tuple stays typed for assertions.
    const fetchSpy = vi.fn(async (_url: string, _init?: UpstreamInit) => Response.json(body));
    vi.stubGlobal('fetch', fetchSpy);
    return fetchSpy;
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('GET /gif/giphy', () => {
    it('is reachable under the /gif prefix the worker route pattern matches', async () => {
        const fetchSpy = stubUpstream();

        const response = await app.request('/gif/giphy?q=cat&type=stickers', {}, ENV);

        expect(response.status).toBe(200);
        expect(fetchSpy).toHaveBeenCalledOnce();
        expect(fetchSpy.mock.calls[0][0]).toContain('https://api.giphy.com/v1/stickers/search');
    });

    it('passes the upstream JSON through untouched', async () => {
        stubUpstream({ data: [{ id: 'gif-1' }] });

        const response = await app.request('/gif/giphy', {}, ENV);

        expect(await response.json()).toEqual({ data: [{ id: 'gif-1' }] });
    });

    it('accepts a pasted over-long term instead of failing the request', async () => {
        const fetchSpy = stubUpstream();

        const response = await app.request(`/gif/giphy?q=${'cat'.repeat(100)}`, {}, ENV);

        expect(response.status).toBe(200);
        expect(new URL(fetchSpy.mock.calls[0][0]).searchParams.get('q')).toHaveLength(100);
    });

    it('rejects a content type it does not serve', async () => {
        stubUpstream();

        const response = await app.request('/gif/giphy?type=videos', {}, ENV);

        expect(response.status).toBe(400);
    });

    it('fails loudly when the API key secret is missing', async () => {
        const fetchSpy = stubUpstream();

        const response = await app.request('/gif/giphy', {}, {});

        expect(response.status).toBe(500);
        expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('caches only a successful response, so a transient failure is not pinned at the edge', async () => {
        const fetchSpy = stubUpstream();

        // Emoji holds the longest TTL, so it is where a cached error would hurt most.
        await app.request('/gif/giphy?type=emoji', {}, ENV);

        expect(fetchSpy.mock.calls[0][1]?.cf).toEqual({
            cacheEverything: true,
            cacheTtlByStatus: { '200-299': GIPHY_CACHE_TTL.emoji, '300-599': 0 },
        });
    });
});

describe('GET /gif/featured', () => {
    it('applies the same status guard to the klipy path', async () => {
        const fetchSpy = stubUpstream();

        await app.request('/gif/featured', {}, ENV);

        expect(fetchSpy.mock.calls[0][1]?.cf).toEqual({
            cacheEverything: true,
            cacheTtlByStatus: { '200-299': GIF_CACHE_TTL.featured, '300-599': 0 },
        });
    });
});
