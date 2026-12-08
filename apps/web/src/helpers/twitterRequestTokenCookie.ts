import { NODE_ENV } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import type { NextRequest } from 'next/server.js';

/**
 * X signs in over OAuth 1.0a, and next-auth skips its state, PKCE and nonce checks on that branch:
 * the callback accepts any `oauth_token` and `oauth_verifier`. A callback link made from someone
 * else's X login would therefore bind their X account to whoever opens it while signed in, and they
 * could then sign in as that person.
 *
 * So the browser that starts a sign-in gets a cookie named after the request token, and the callback
 * only runs when that cookie comes back. One cookie per token, so two sign-ins started side by side
 * do not overwrite each other. Lax keeps it on the redirect back from X and off cross-site POSTs.
 */
const COOKIE_PREFIX = 'x-oauth-request.';
const COOKIE_PATH = '/api/auth/callback';
const COOKIE_MAX_AGE_SECONDS = 15 * 60;

// The token becomes part of a cookie name, so only plain token characters are accepted.
const REQUEST_TOKEN_PATTERN = /^[\w-]{1,128}$/;

function serializeCookie(requestToken: string, value: string, maxAge: number) {
    const secure = envs.shared.NODE_ENV === NODE_ENV.Production ? '; Secure' : '';
    return `${COOKIE_PREFIX}${requestToken}=${value}; Path=${COOKIE_PATH}; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`;
}

function withCookie(response: Response, cookie: string) {
    const headers = new Headers(response.headers);
    headers.append('Set-Cookie', cookie);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function parseRequestToken(params: URLSearchParams) {
    // next-auth reads the last duplicate and `get` the first; accept only an unambiguous one.
    const tokens = params.getAll('oauth_token');
    return tokens.length === 1 && REQUEST_TOKEN_PATTERN.test(tokens[0]) ? tokens[0] : null;
}

/** The X page next-auth sends the browser to: a Location header, or `{ url }` for `signIn()`. */
async function resolveAuthorizationUrl(response: Response) {
    const location = response.headers.get('location');
    if (location) return location;
    const body = (await response
        .clone()
        .json()
        .catch(() => null)) as { url?: unknown } | null;
    return typeof body?.url === 'string' ? body.url : null;
}

/** Marks this browser as the one that asked for the request token in next-auth's sign-in response. */
export async function rememberTwitterRequestToken(response: Response) {
    const url = await resolveAuthorizationUrl(response);
    if (!url || !URL.canParse(url)) return response;
    const requestToken = parseRequestToken(new URL(url).searchParams);
    return requestToken ? withCookie(response, serializeCookie(requestToken, '1', COOKIE_MAX_AGE_SECONDS)) : response;
}

/** The callback's request token when this browser asked for it, otherwise null. */
export function getOwnTwitterRequestToken(request: NextRequest) {
    const requestToken = parseRequestToken(request.nextUrl.searchParams);
    return requestToken && request.cookies.has(`${COOKIE_PREFIX}${requestToken}`) ? requestToken : null;
}

export function forgetTwitterRequestToken(response: Response, requestToken: string) {
    return withCookie(response, serializeCookie(requestToken, '', 0));
}
