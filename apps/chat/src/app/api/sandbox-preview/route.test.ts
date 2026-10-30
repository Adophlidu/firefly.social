import { afterEach, describe, expect, it, vi } from 'vitest';

import { GET } from '#/app/api/sandbox-preview/route.js';

function request(params: Record<string, string>, headers?: HeadersInit) {
    return new Request(`https://firefly.social/chat-iframe/api/sandbox-preview?${new URLSearchParams(params)}`, {
        // Same-origin is what our own pages send; tests that omit Sec-Fetch-Site must set it explicitly.
        headers: { 'sec-fetch-site': 'same-origin', ...headers },
    });
}

function redirect(location: string) {
    return new Response(null, { status: 302, headers: { location } });
}

function mockUpstream(contentType: string) {
    const fetchMock = vi.fn(async (input: string) => {
        const response = new Response('<script>alert(1)</script>', { headers: { 'content-type': contentType } });
        Object.defineProperty(response, 'url', { value: input });
        return response;
    });
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('sandbox-preview route', () => {
    it('refuses to render a non-PDF page inline', async () => {
        const fetchMock = mockUpstream('text/html');
        for (const url of [
            'https://sb-1.vercel.run/',
            'https://sb-1.vercel.run/page.html',
            'https://sb-1.vercel.run/x.svg',
        ]) {
            const response = await GET(request({ url, inline: '1' }));
            expect(response.status).toBe(400);
        }

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('serves a PDF inline with a forced type and nosniff', async () => {
        mockUpstream('text/html');
        const response = await GET(request({ url: 'https://sb-1.vercel.run/doc.pdf', inline: '1' }));
        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toBe('application/pdf');
        expect(response.headers.get('content-disposition')).toBe('inline; filename="doc.pdf"');
        expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    });

    it('rejects cross-site, same-site, and headerless callers before fetching', async () => {
        const fetchMock = mockUpstream('application/pdf');
        for (const site of ['cross-site', 'same-site', 'none']) {
            const response = await GET(
                request({ url: 'https://sb-1.vercel.run/doc.pdf', inline: '1' }, { 'sec-fetch-site': site }),
            );
            expect(response.status).toBe(403);
        }

        // A bare Request with no Sec-Fetch-Site (curl / scripts) must not proxy either.
        const headerless = await GET(
            new Request(
                'https://firefly.social/chat-iframe/api/sandbox-preview?url=https%3A%2F%2Fsb-1.vercel.run%2Fdoc.pdf&inline=1',
            ),
        );
        expect(headerless.status).toBe(403);
        expect(fetchMock).not.toHaveBeenCalled();

        const sameOrigin = await GET(
            request({ url: 'https://sb-1.vercel.run/doc.pdf', inline: '1' }, { 'sec-fetch-site': 'same-origin' }),
        );
        expect(sameOrigin.status).toBe(200);
    });

    it('never follows a redirect off the sandbox allowlist', async () => {
        const fetchMock = vi.fn(async () => redirect('http://169.254.169.254/latest/meta-data/'));
        vi.stubGlobal('fetch', fetchMock);
        const response = await GET(request({ url: 'https://sb-1.vercel.run/', download: '1' }));
        expect(response.status).toBe(400);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock.mock.calls[0]).toEqual([
            'https://sb-1.vercel.run/',
            expect.objectContaining({ redirect: 'manual' }),
        ]);
    });

    it('follows relative redirects within the allowlist', async () => {
        const fetchMock = vi.fn(async (input: string) =>
            input === 'https://sb-1.vercel.run/' ? redirect('/index.html') : new Response('ok'),
        );
        vi.stubGlobal('fetch', fetchMock);
        const response = await GET(request({ url: 'https://sb-1.vercel.run/', download: '1' }));
        expect(response.status).toBe(200);
        expect(fetchMock.mock.calls.map(([input]) => input)).toEqual([
            'https://sb-1.vercel.run/',
            'https://sb-1.vercel.run/index.html',
        ]);
    });

    it('gives up on a redirect loop', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => redirect('https://sb-1.vercel.run/')),
        );
        const response = await GET(request({ url: 'https://sb-1.vercel.run/', download: '1' }));
        expect(response.status).toBe(400);
    });

    it('flags a generated directory listing', async () => {
        vi.stubGlobal(
            'fetch',
            vi
                .fn()
                .mockResolvedValueOnce(new Response('<title>Directory listing for /</title><hr><ul></ul><hr>'))
                .mockResolvedValueOnce(new Response('<title>Whales</title>')),
        );
        const listing = await GET(request({ url: 'https://sb-1.vercel.run/', listing: '1' }));
        expect(await listing.json()).toEqual({ listing: true });
        const page = await GET(request({ url: 'https://sb-1.vercel.run/', listing: '1' }));
        expect(await page.json()).toEqual({ listing: false });
    });

    it('does not flag a missing or off-allowlist preview as a listing', async () => {
        vi.stubGlobal(
            'fetch',
            vi
                .fn()
                .mockResolvedValueOnce(new Response('<title>Index of /</title>', { status: 404 }))
                .mockResolvedValueOnce(redirect('https://evil.example/')),
        );

        for (let i = 0; i < 2; i += 1) {
            const response = await GET(request({ url: 'https://sb-1.vercel.run/', listing: '1' }));
            expect(await response.json()).toEqual({ listing: false });
        }
    });

    it('sandboxes downloads', async () => {
        mockUpstream('text/html');
        const response = await GET(request({ url: 'https://sb-1.vercel.run/', download: '1' }));
        expect(response.status).toBe(200);
        expect(response.headers.get('content-disposition')).toBe('attachment; filename="index.html"');
        expect(response.headers.get('content-security-policy')).toBe('sandbox');
        expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    });
});
