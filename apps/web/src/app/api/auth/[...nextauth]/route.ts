import type { NextRequestContext } from '@dimensiondev/types';
import { type NextRequest, NextResponse } from 'next/server.js';
import urlcat from 'urlcat';

import { authOptions } from '#/app/api/auth/[...nextauth]/options.js';
import { DeleteCookieScript, MaskDelegateCookieName } from '#/app/api/mask/delegate-x-token/shared.js';
import { Auth } from '#/esm/Auth.js';
import { isMobileUserAgent } from '#/helpers/isMobileUserAgent.js';
import { redirectAsDocument } from '#/helpers/redirectAsDocument.js';
import {
    forgetTwitterRequestToken,
    getOwnTwitterRequestToken,
    rememberTwitterRequestToken,
} from '#/helpers/twitterRequestTokenCookie.js';

type AuthRouteContext = NextRequestContext<{ nextauth?: string[] }>;

const nextAuthHandler = Auth(authOptions);

/** next-auth, plus the check that an X callback answers a sign-in this browser started. */
async function handler(request: NextRequest, context?: AuthRouteContext): Promise<Response> {
    // The route params, not the pathname: they are what next-auth routes on, after decoding.
    const [action, provider] = (await context?.params)?.nextauth ?? [];
    if (provider !== 'twitter') return nextAuthHandler(request, context);

    if (action === 'signin' && request.method === 'POST') {
        return rememberTwitterRequestToken(await nextAuthHandler(request, context));
    }

    if (action === 'callback') {
        const requestToken = getOwnTwitterRequestToken(request);
        if (!requestToken) {
            return NextResponse.redirect(new URL('/auth/error?error=OAuthCallback', request.url), 303);
        }
        return forgetTwitterRequestToken(await nextAuthHandler(request, context), requestToken);
    }

    return nextAuthHandler(request, context);
}

// OAuth callbacks that answer with a document instead of the 302 next-auth produces.
// Android Chrome treats the provider -> callback -> app redirect chain as a link the
// Firefly app should open (the app claims every firefly.social URL), asks the user,
// and on "Deny" drops the navigation together with the session cookie the callback
// just set. Committing the callback as a page keeps the cookie; the follow-up hop is a
// same-origin script navigation that Chrome leaves in the browser. Only mobile
// browsers can hand a navigation to the app, so desktop keeps the plain 302.
const DOCUMENT_CALLBACK_PATHS = new Set(['/api/auth/callback/twitter']);

export { handler as POST };

export async function GET(request: NextRequest, context?: AuthRouteContext) {
    if (request.nextUrl.pathname === '/api/auth/signin') {
        return NextResponse.redirect(
            new URL(
                urlcat('/auth/error', {
                    error: request.nextUrl.searchParams.get('error'),
                }),
                request.url,
            ),
        );
    }

    if (
        request.nextUrl.pathname === '/api/auth/callback/twitter' &&
        request.cookies.get(MaskDelegateCookieName)?.value
    ) {
        const response = new NextResponse(
            `<!doctype html><a id="c" href="#">It's now safe to turn off this page.</a><script>${DeleteCookieScript};c.onclose=()=>window.close()</script>`,
            {
                headers: {
                    'Content-Type': 'text/html, charset=utf-8',
                    'Cache-Control': 'no-cache, no-store, must-revalidate',
                },
            },
        );
        response.cookies.delete({
            name: MaskDelegateCookieName,
            path: '/api/auth/callback/twitter',
        });
        return response;
    }

    const response = await handler(request, context);
    const asDocument =
        DOCUMENT_CALLBACK_PATHS.has(request.nextUrl.pathname) && isMobileUserAgent(request.headers.get('user-agent'));
    return asDocument ? redirectAsDocument(response) : response;
}
