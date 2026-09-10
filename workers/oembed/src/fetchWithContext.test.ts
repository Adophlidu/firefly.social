import { fetchWithContext } from '@dimensiondev/workers-shared/helpers/fetchWithContext.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

function createContext() {
    // Inbound request carries a browser UA that must not leak to the target.
    return { req: { raw: { headers: new Headers({ 'user-agent': 'inbound-browser-ua' }) } } } as never;
}

function getRequestHeaders(spy: ReturnType<typeof vi.fn>) {
    const init = spy.mock.calls[0]?.[1] as RequestInit | undefined;
    return new Headers(init?.headers);
}

describe('fetchWithContext', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('forces the default UA and strips the inbound browser UA', async () => {
        const fetchSpy = vi.fn(async () => new Response('', { status: 200 }));
        vi.stubGlobal('fetch', fetchSpy);

        await fetchWithContext(new URL('https://example.com/'), { context: createContext() });

        expect(getRequestHeaders(fetchSpy).get('user-agent')).toBe('Mozilla/5.0 (compatible; Firefly/1.0)');
    });

    it('keeps the caller UA when keepUserAgent is set (OG scrapers need Twitterbot)', async () => {
        const fetchSpy = vi.fn(async () => new Response('', { status: 200 }));
        vi.stubGlobal('fetch', fetchSpy);

        await fetchWithContext(new URL('https://example.com/'), {
            headers: { 'User-Agent': 'Twitterbot/1.0' },
            keepUserAgent: true,
            context: createContext(),
        });

        expect(getRequestHeaders(fetchSpy).get('user-agent')).toBe('Twitterbot/1.0');
    });

    it('still forces the default UA without keepUserAgent even if a UA header is passed', async () => {
        const fetchSpy = vi.fn(async () => new Response('', { status: 200 }));
        vi.stubGlobal('fetch', fetchSpy);

        await fetchWithContext(new URL('https://example.com/'), {
            headers: { 'User-Agent': 'Twitterbot/1.0' },
            context: createContext(),
        });

        expect(getRequestHeaders(fetchSpy).get('user-agent')).toBe('Mozilla/5.0 (compatible; Firefly/1.0)');
    });
});
