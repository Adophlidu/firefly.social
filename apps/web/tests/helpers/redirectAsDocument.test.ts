import { describe, expect, it } from 'vitest';

import { redirectAsDocument } from '#/helpers/redirectAsDocument.js';

function createRedirect(location: string, init?: { status?: number; cookies?: string[] }) {
    const headers = new Headers({ location });
    for (const cookie of init?.cookies ?? []) headers.append('set-cookie', cookie);
    return new Response(null, { status: init?.status ?? 302, headers });
}

describe('redirectAsDocument', () => {
    it('turns a redirect into a 200 document that navigates to the same location', async () => {
        const response = redirectAsDocument(createRedirect('https://firefly.social/signup?step=login'));

        expect(response.status).toBe(200);
        expect(response.headers.get('location')).toBeNull();
        expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
        expect(response.headers.get('cache-control')).toContain('no-store');
        const html = await response.text();
        expect(html).toContain('href="https://firefly.social/signup?step=login"');
        expect(html).toContain('url=https://firefly.social/signup?step=login');
        expect(html).toContain('location.replace(');
    });

    it('shows a signing-in notice and keeps a manual Continue link as fallback', async () => {
        const response = redirectAsDocument(createRedirect('https://firefly.social/'));

        const html = await response.text();
        expect(html).toContain('<p>Signing in…</p>');
        expect(html).toContain('>Continue</a>');
        expect(html).toContain('color-scheme:light dark');
    });

    it('keeps every Set-Cookie header of the redirect', () => {
        const response = redirectAsDocument(
            createRedirect('https://firefly.social/', {
                cookies: ['__Secure-next-auth.session-token=a; Path=/; Secure', 'next-auth.callback-url=; Max-Age=0'],
            }),
        );

        expect(response.headers.getSetCookie()).toEqual([
            '__Secure-next-auth.session-token=a; Path=/; Secure',
            'next-auth.callback-url=; Max-Age=0',
        ]);
    });

    it('escapes the location before embedding it in the markup', async () => {
        const response = redirectAsDocument(createRedirect('https://firefly.social/?a=1&b="<x>"'));

        const html = await response.text();
        expect(html).toContain('href="https://firefly.social/?a=1&amp;b=&quot;&lt;x&gt;&quot;"');
        expect(html).not.toContain('<x>');
    });

    it('returns non-redirect responses untouched', () => {
        const ok = new Response('{}', { status: 200 });
        expect(redirectAsDocument(ok)).toBe(ok);

        const noLocation = new Response(null, { status: 302 });
        expect(redirectAsDocument(noLocation)).toBe(noLocation);
    });
});
