import { afterEach, describe, expect, it, vi } from 'vitest';

import { GET } from '#/app/api/sandbox-preview/route.js';

function request(params: Record<string, string>) {
    return new Request(`https://firefly.social/chat-iframe/api/sandbox-preview?${new URLSearchParams(params)}`);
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

    it('sandboxes downloads', async () => {
        mockUpstream('text/html');
        const response = await GET(request({ url: 'https://sb-1.vercel.run/', download: '1' }));
        expect(response.status).toBe(200);
        expect(response.headers.get('content-disposition')).toBe('attachment; filename="index.html"');
        expect(response.headers.get('content-security-policy')).toBe('sandbox');
        expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    });
});
