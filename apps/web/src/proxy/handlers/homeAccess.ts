import { PageRoute } from '@dimensiondev/enums';
import { hasLocalePrefix, stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { type NextRequest, NextResponse } from 'next/server.js';

import { HOME_SESSION_HINT_COOKIE, parseHomeSessionHint } from '#/helpers/homeSessionHint.js';

// Only the personalized Following feed requires a session. The Discover feed
// at /posts is public and must stay browsable while signed out.
const GATED_HOME_PATHS = new Set<string>([PageRoute.FollowingPosts]);

// Only a full document navigation may be redirected. A redirect served to a
// router prefetch or RSC data request poisons the client router's cache:
// /signup prefetches the Following feed mid-login while the hint cookie still
// says signed-out, and the later router.replace() consumes the cached redirect
// and strands the user on /signup. Vercel's edge strips the Next-internal
// request headers (rsc, next-router-prefetch, …) from external requests, so
// they cannot be relied on here; the `_rsc` cache-busting search param and the
// browser-controlled `sec-fetch-dest` header survive. The cookie is only a
// routing hint — HomeAccessReadyBoundary is the actual client-side guard.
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

export function handleHomeAccess(request: NextRequest): NextResponse | undefined {
    if (request.method !== 'GET') return;

    const pathname = stripLocalePathname(request.nextUrl.pathname);
    if (!GATED_HOME_PATHS.has(pathname)) return;
    if (!isDocumentNavigation(request)) return;
    if (parseHomeSessionHint(request.cookies.get(HOME_SESSION_HINT_COOKIE)?.value) !== '0') return;

    const destination = request.nextUrl.clone();
    const localePrefix = hasLocalePrefix(request.nextUrl.pathname) ? `/${request.nextUrl.pathname.split('/')[1]}` : '';
    destination.pathname = `${localePrefix}${PageRoute.Signup}`;
    destination.search = '';
    return NextResponse.redirect(destination);
}
