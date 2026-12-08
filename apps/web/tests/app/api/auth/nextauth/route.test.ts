import { NextRequest } from 'next/server.js';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { nextAuth } = vi.hoisted(() => ({ nextAuth: vi.fn() }));

vi.mock('#/app/api/auth/[...nextauth]/options.js', () => ({ authOptions: {} }));
vi.mock('#/esm/Auth.js', () => ({ Auth: () => nextAuth }));

import { GET, POST } from '#/app/api/auth/[...nextauth]/route.js';

const ORIGIN = 'https://firefly.social';
const AUTHORIZE_URL = 'https://api.x.com/oauth/authenticate?oauth_token=own-token&oauth_token_secret=s';

function contextOf(...nextauth: string[]) {
    return { params: Promise.resolve({ nextauth }) };
}

function signIn(provider = 'twitter') {
    return POST(
        new NextRequest(`${ORIGIN}/api/auth/signin/${provider}`, { method: 'POST' }),
        contextOf('signin', provider),
    );
}

function callback(query: string, options: { cookie?: string; path?: string; method?: 'GET' | 'POST' } = {}) {
    const { cookie, path = 'twitter', method = 'GET' } = options;
    const request = new NextRequest(`${ORIGIN}/api/auth/callback/${path}?${query}`, {
        method,
        headers: cookie ? { cookie } : {},
    });
    return (method === 'GET' ? GET : POST)(request, contextOf('callback', 'twitter'));
}

function expectRefused(response: Response) {
    expect(nextAuth).not.toHaveBeenCalled();
    expect(response.headers.get('location')).toBe(`${ORIGIN}/auth/error?error=OAuthCallback`);
    expect(response.headers.getSetCookie()).toEqual([]);
}

describe('/api/auth/[...nextauth] X sign-in', () => {
    beforeEach(() => {
        nextAuth.mockReset();
    });

    test('sign-in marks the browser and keeps the JSON body and cookies', async () => {
        nextAuth.mockResolvedValue(
            Response.json({ url: AUTHORIZE_URL }, { headers: { 'Set-Cookie': 'next-auth.callback-url=x' } }),
        );

        const response = await signIn();
        const cookies = response.headers.getSetCookie();

        await expect(response.json()).resolves.toEqual({ url: AUTHORIZE_URL });
        expect(cookies).toHaveLength(2);
        expect(cookies[1]).toMatch(/^x-oauth-request\.own-token=1; /);
        expect(cookies[1]).toContain('HttpOnly');
        expect(cookies[1]).toContain('SameSite=Lax');
    });

    test('sign-in answered with a redirect marks the browser too', async () => {
        nextAuth.mockResolvedValue(new Response(null, { status: 302, headers: { Location: AUTHORIZE_URL } }));

        const response = await signIn();

        expect(response.headers.get('location')).toBe(AUTHORIZE_URL);
        expect(response.headers.getSetCookie()[0]).toMatch(/^x-oauth-request\.own-token=1; /);
    });

    test('a failed sign-in and other providers set no mark', async () => {
        nextAuth.mockImplementation(async () => Response.json({ url: `${ORIGIN}/api/auth/error?error=OAuthSignin` }));
        expect((await signIn()).headers.getSetCookie()).toEqual([]);

        nextAuth.mockImplementation(async () => Response.json({ url: AUTHORIZE_URL }));
        expect((await signIn('google')).headers.getSetCookie()).toEqual([]);
    });

    test('the callback runs for the browser that asked, and drops the mark', async () => {
        nextAuth.mockResolvedValue(
            new Response(null, {
                status: 302,
                headers: { Location: ORIGIN, 'Set-Cookie': 'next-auth.session-token=s' },
            }),
        );

        const response = await callback('oauth_token=own-token&oauth_verifier=v', {
            cookie: 'x-oauth-request.other=1; x-oauth-request.own-token=1',
        });
        const cookies = response.headers.getSetCookie();

        expect(nextAuth).toHaveBeenCalledTimes(1);
        expect(response.headers.get('location')).toBe(ORIGIN);
        expect(cookies[0]).toBe('next-auth.session-token=s');
        expect(cookies[1]).toMatch(/^x-oauth-request\.own-token=; .*Max-Age=0/);
    });

    test('a callback link from another browser is refused', async () => {
        expectRefused(await callback('oauth_token=attacker&oauth_verifier=v'));
        expectRefused(
            await callback('oauth_token=attacker&oauth_verifier=v', { cookie: 'x-oauth-request.own-token=1' }),
        );
    });

    test('the check cannot be skipped with POST, an encoded path or duplicate tokens', async () => {
        const cookie = 'x-oauth-request.own-token=1';
        expectRefused(await callback('oauth_token=attacker&oauth_verifier=v', { cookie, method: 'POST' }));
        expectRefused(await callback('oauth_token=attacker&oauth_verifier=v', { cookie, path: '%74witter' }));
        expectRefused(await callback('oauth_token=own-token&oauth_token=attacker&oauth_verifier=v', { cookie }));
    });

    test('declining on X lands on the error page', async () => {
        expectRefused(await callback('denied=own-token', { cookie: 'x-oauth-request.own-token=1' }));
    });
});
