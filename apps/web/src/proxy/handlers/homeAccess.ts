import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { hasLocalePrefix, stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { type NextRequest, NextResponse } from 'next/server.js';

import { SIGNED_IN_ONLY_ROUTES } from '#/constants/signedInOnlyRoutes.js';
import { HOME_SESSION_HINT_COOKIE, parseHomeSessionHint } from '#/helpers/homeSessionHint.js';
import { buildSignupPath } from '#/helpers/signupNextPath.js';

// Only a full document navigation may be redirected. A redirect served to a
// router prefetch or RSC data request poisons the client router's cache:
// /signup prefetches the Following feed mid-login while the hint cookie still
// says signed-out, and the later router.replace() consumes the cached redirect
// and strands the user on /signup (FW-8157). Next and Vercel's edge normalize
// away the Next-internal request headers (rsc, next-router-prefetch, …) and the
// `_rsc` search param before the proxy runs, so those checks are best effort;
// the browser-controlled `sec-fetch-dest` header is the guard that holds.
function isDocumentNavigation(request: NextRequest) {
    if (request.nextUrl.searchParams.has('_rsc')) return false;
    if (
        request.headers.has('rsc') ||
        request.headers.has('next-router-prefetch') ||
        request.headers.has('next-router-segment-prefetch')
    ) {
        return false;
    }
    const dest = request.headers.get('sec-fetch-dest');
    if (dest && dest !== 'document') return false;
    return true;
}

function isSignedInOnlyRoute(pathname: string) {
    return SIGNED_IN_ONLY_ROUTES.some((route) => isRoutePathname(pathname, route));
}

/**
 * Send a signed-out document navigation to a signed-in-only route straight to /signup,
 * with `?next=` pointing back at the requested page. The decision reads the
 * `firefly_session_hint` cookie, which the client writes from the persisted Firefly
 * session: anything but `1` (missing, `0`, forged) counts as signed out. A visitor whose
 * cookie is missing while a session exists locally, e.g. after clearing cookies, lands on
 * /signup once, where the client restores the hint and returns them to `next`. The
 * gated routes live in `constants/signedInOnlyRoutes.ts`.
 */
export function handleHomeAccess(request: NextRequest): NextResponse | undefined {
    if (request.method !== 'GET') return;

    const pathname = stripLocalePathname(request.nextUrl.pathname);
    if (!isSignedInOnlyRoute(pathname)) return;
    if (!isDocumentNavigation(request)) return;
    if (parseHomeSessionHint(request.cookies.get(HOME_SESSION_HINT_COOKIE)?.value) === '1') return;

    const destination = request.nextUrl.clone();
    const localePrefix = hasLocalePrefix(request.nextUrl.pathname) ? `/${request.nextUrl.pathname.split('/')[1]}` : '';
    const [signupPathname, signupSearch = ''] = buildSignupPath(`${pathname}${request.nextUrl.search}`).split('?');
    destination.pathname = `${localePrefix}${signupPathname}`;
    destination.search = signupSearch;

    const response = NextResponse.redirect(destination);
    // Per-visitor decision: never let a shared cache replay it for the next visitor.
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
}
