import type { Context } from 'hono';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchWithContext } from '#/helpers/fetchWithContext.js';

const SECRET = 'test-bypass-secret';
const context = { env: { VERCEL_PROTECTION_BYPASS: SECRET } } as unknown as Context;

function mockFetch(...responses: Response[]) {
    const fetchMock = vi.fn<typeof fetch>();
    for (const response of responses) fetchMock.mockResolvedValueOnce(response);
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
}

function sentBypass(fetchMock: ReturnType<typeof mockFetch>, call: number) {
    return new Headers(fetchMock.mock.calls[call][1]?.headers).get('x-vercel-protection-bypass');
}

function redirectTo(location: string, status = 302) {
    return new Response(null, { status, headers: { Location: location } });
}

describe('fetchWithContext', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('sends the bypass secret to firefly.social and its subdomains', async () => {
        const fetchMock = mockFetch(new Response('ok'), new Response('ok'));
        await fetchWithContext('https://firefly.social/post/1', { context });
        await fetchWithContext('https://preview.firefly.social/post/1', { context });
        expect(sentBypass(fetchMock, 0)).toBe(SECRET);
        expect(sentBypass(fetchMock, 1)).toBe(SECRET);
    });

    it('never sends the bypass secret to third-party hosts', async () => {
        const fetchMock = mockFetch(new Response('ok'), new Response('ok'), new Response('ok'));
        await fetchWithContext('https://firefly-attacker.vercel.app/a.png', { context });
        await fetchWithContext('https://firefly.social.evil.com/a.png', { context });
        await fetchWithContext('https://evil.com/a.png', {
            context,
            headers: { 'x-vercel-protection-bypass': 'caller-supplied' },
        });
        expect(sentBypass(fetchMock, 0)).toBeNull();
        expect(sentBypass(fetchMock, 1)).toBeNull();
        expect(sentBypass(fetchMock, 2)).toBeNull();
    });

    it('sends nothing when the secret is not configured', async () => {
        const fetchMock = mockFetch(new Response('ok'));
        await fetchWithContext('https://firefly.social/', { context: { env: {} } as unknown as Context });
        expect(sentBypass(fetchMock, 0)).toBeNull();
    });

    it('drops the secret when a first-party URL redirects off-site', async () => {
        const fetchMock = mockFetch(redirectTo('https://evil.com/x'), new Response('final'));
        const response = await fetchWithContext('https://firefly.social/i/abc', { context });
        expect(await response.text()).toBe('final');
        expect(fetchMock.mock.calls[0][1]?.redirect).toBe('manual');
        expect(String(fetchMock.mock.calls[1][0])).toBe('https://evil.com/x');
        expect(sentBypass(fetchMock, 1)).toBeNull();
    });

    it('keeps the secret on a redirect that stays on firefly.social', async () => {
        const fetchMock = mockFetch(redirectTo('/post/1'), new Response('final'));
        await fetchWithContext('https://firefly.social/i/abc', { context });
        expect(String(fetchMock.mock.calls[1][0])).toBe('https://firefly.social/post/1');
        expect(sentBypass(fetchMock, 1)).toBe(SECRET);
    });

    it('returns the redirect as-is when the caller asked for manual redirects', async () => {
        const fetchMock = mockFetch(redirectTo('https://evil.com/x'));
        const response = await fetchWithContext('https://firefly.social/i/abc', { context, redirect: 'manual' });
        expect(response.status).toBe(302);
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('turns a POST into a GET on a 303', async () => {
        const fetchMock = mockFetch(redirectTo('https://firefly.social/done', 303), new Response('ok'));
        await fetchWithContext('https://firefly.social/frame', { context, method: 'POST', body: '{}' });
        expect(fetchMock.mock.calls[1][1]?.method).toBe('GET');
        expect(fetchMock.mock.calls[1][1]?.body).toBeUndefined();
    });
});
