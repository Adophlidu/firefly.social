import { compose } from '@dimensiondev/utils/compose';
import { hasLocalePrefix } from '@dimensiondev/utils/stripLocalePathname';
import { type NextRequest, NextResponse } from 'next/server.js';

import { handleClubRoutes } from '#/proxy/handlers/clubRoutes.js';
import { handleCSP } from '#/proxy/handlers/cspHandler.js';
import { handleDevKeyGate } from '#/proxy/handlers/devKeyGate.js';
import { handleDisabledRoutes } from '#/proxy/handlers/disabledRoutes.js';
import { handleHomeAccess } from '#/proxy/handlers/homeAccess.js';
import { handleLegacyRedirects } from '#/proxy/handlers/legacyRedirects.js';
import {
    addPrefixToRewriteResponse,
    buildPrefixedRewriteUrl,
    resolveLocaleFromRequest,
} from '#/proxy/handlers/localeRewrite.js';
import { handlePerpsRoutes } from '#/proxy/handlers/perpsRoutes.js';
import { handlePostRequests } from '#/proxy/handlers/postRequests.js';
import { foldLensNamespace, handleProfileRoutes } from '#/proxy/handlers/profileRoutes.js';
import { handleReferralTracking } from '#/proxy/handlers/referralTracking.js';
import { handleTokenRequests } from '#/proxy/handlers/tokenRequests.js';

import proxyRewriteRoutes from '../.next-config/rewrite.config.json' with { type: 'json' };

type ProxyHandler = (request: NextRequest, next: () => NextResponse | undefined) => NextResponse | undefined;
type MiddlewareHandler = (request: NextRequest) => NextResponse | undefined;

// '/i' hosts short-link redirects (app/i/[hash]/route.ts) and must reach the route un-prefixed.
// The rewrite.config.json paths (e.g. '/firefly-hotpot-iframe') are embedded by URL from
// outside firefly.social and must keep their exact, un-prefixed path.
const localeRewriteExcludedPaths = [...Object.keys(proxyRewriteRoutes), '/next-debug.log', '/i'];
const publicAssetPrefixes = ['/.well-known', '/font', '/image', '/music', '/svg'] as const;
const publicAssetExtensionPattern =
    /\.(?:svg|png|jpg|jpeg|gif|webp|js|css|map|ico|xml|txt|ttf|otf|woff|woff2|mp3|mp4|webm|webmanifest)$/;

const handlers = [
    handleCSP,
    handleLegacyRedirects,
    handleProfileRoutes,
    handleClubRoutes,
    handlePostRequests,
    handleTokenRequests,
] satisfies ProxyHandler[];

function adaptMiddleware(handler: ProxyHandler) {
    return (next: MiddlewareHandler): MiddlewareHandler => {
        return (request: NextRequest) => handler(request, () => next(request));
    };
}

function shouldSkipLocaleRewrite(pathname: string) {
    return localeRewriteExcludedPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

function isPublicAssetPath(pathname: string) {
    return (
        publicAssetPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)) ||
        publicAssetExtensionPattern.test(pathname)
    );
}

export default function proxy(request: NextRequest) {
    request.headers.set('X-URL', request.url);
    // Internal-only header (set by handleTokenRequests); never trust an inbound value.
    request.headers.delete('X-SEARCH-PARAMS');

    const { pathname } = request.nextUrl;
    const devKeyGateResponse = isPublicAssetPath(pathname) ? undefined : handleDevKeyGate(request);
    if (devKeyGateResponse) return devKeyGateResponse;
    const disabledRouteResponse = handleDisabledRoutes(request);
    if (disabledRouteResponse) return disabledRouteResponse;
    const perpsRouteResponse = handlePerpsRoutes(request);
    if (perpsRouteResponse) return perpsRouteResponse;
    const homeAccessResponse = handleHomeAccess(request);
    if (homeAccessResponse) return homeAccessResponse;

    // Skip locale rewrite for external app proxies and already-prefixed locale routes.
    if (shouldSkipLocaleRewrite(pathname) || isPublicAssetPath(pathname) || hasLocalePrefix(pathname)) {
        // A locale-prefixed Lens profile URL skips handleProfileRoutes but still needs its namespace folded.
        const foldedPathname = hasLocalePrefix(pathname)
            ? foldLensNamespace(pathname, request.nextUrl.searchParams)
            : pathname;
        const destination = request.nextUrl.clone();
        destination.pathname = foldedPathname;
        const response =
            foldedPathname === pathname
                ? NextResponse.next({ request })
                : NextResponse.rewrite(destination, { request });
        handleReferralTracking(request, response);
        return response;
    }

    // Resolve locale for rewrite (still reads the locale cookie internally).
    const locale = resolveLocaleFromRequest(request);

    const middleware = compose<MiddlewareHandler>(
        ...handlers.map(adaptMiddleware),
        // Terminal: rewrite to /{locale}/... path
        () => {
            const url = buildPrefixedRewriteUrl(request, locale);
            return NextResponse.rewrite(url, { request });
        },
    );

    let response = middleware(request);

    if (response) {
        // If a handler produced a rewrite (not the terminal), add locale prefix to it
        response = addPrefixToRewriteResponse(response, request, locale);

        // Intentionally NOT setting geo/locale cookies here. Middleware must not
        // Set-Cookie on regular HTML responses: Vercel's CDN refuses to cache any
        // response carrying Set-Cookie, which silently disables ISR/CDN caching for
        // cookieless (crawler/first-visit) traffic — exactly the traffic we want
        // cached. An explicit locale choice is persisted by the changeCookies server
        // action; geo hints are fetched client-side from /api/geo.
    }

    return response;
}

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|api|js(?:/|$)|font(?:/|$)|image(?:/|$)|music(?:/|$)|svg(?:/|$)|\\.well-known(?:/|$)|.*\\.(?:svg|png|jpg|jpeg|gif|webp|js|css|map|ico|xml|txt|ttf|otf|woff|woff2|mp3|mp4|webm|webmanifest)$).*)',
    ],
};
