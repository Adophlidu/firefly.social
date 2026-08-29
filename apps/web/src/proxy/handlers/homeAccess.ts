import { PageRoute } from '@dimensiondev/enums';
import { hasLocalePrefix, stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { type NextRequest, NextResponse } from 'next/server.js';

import { HOME_SESSION_HINT_COOKIE, parseHomeSessionHint } from '#/helpers/homeSessionHint.js';

// Only the personalized Following feed requires a session. The Discover feed
// at /posts is public and must stay browsable while signed out.
const GATED_HOME_PATHS = new Set<string>([PageRoute.FollowingPosts]);

export function handleHomeAccess(request: NextRequest): NextResponse | undefined {
    if (request.method !== 'GET') return;

    const pathname = stripLocalePathname(request.nextUrl.pathname);
    if (!GATED_HOME_PATHS.has(pathname)) return;
    if (parseHomeSessionHint(request.cookies.get(HOME_SESSION_HINT_COOKIE)?.value) !== '0') return;

    const destination = request.nextUrl.clone();
    const localePrefix = hasLocalePrefix(request.nextUrl.pathname) ? `/${request.nextUrl.pathname.split('/')[1]}` : '';
    destination.pathname = `${localePrefix}${PageRoute.Signup}`;
    destination.search = '';
    return NextResponse.redirect(destination);
}
