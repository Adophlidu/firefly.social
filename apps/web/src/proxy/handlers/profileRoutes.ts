import { isFollowCategory } from '@dimensiondev/constants/computed';
import { SocialProfileCategory, Source, WalletProfileCategory } from '@dimensiondev/enums';
import { resolveProfileSourceInURL } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { type NextRequest, NextResponse } from 'next/server.js';
import urlcat from 'urlcat';

import { isProfilePageSource, isSocialSource } from '#/helpers/isSource.js';
import { formatLensRouteId } from '#/helpers/lensRouteId.js';
import { parseProfileUrl } from '#/helpers/parseProfileUrl.js';

const LENS_PROFILE_PATH_RE = /^((?:\/[^/]+)?\/profile\/lens\/)([^/]+)(.*)$/u;

/**
 * Folds `?namespace=<address>` into the Lens `[id]` segment (`foo` -> `foo:0x…`, see
 * `formatLensRouteId`): layouts and cached loaders only see route params, and the local name
 * alone resolves the global account. Also matches a locale-prefixed path.
 */
function foldLensRouteId(id: string, searchParams: URLSearchParams) {
    // already a route id
    if (/:|%3A/iu.test(id)) return id;
    return formatLensRouteId(id, searchParams.get('namespace'));
}

export function foldLensNamespace(pathname: string, searchParams: URLSearchParams) {
    const match = pathname.match(LENS_PROFILE_PATH_RE);
    if (!match) return pathname;
    const [, prefix, id, rest] = match;
    return `${prefix}${foldLensRouteId(id, searchParams)}${rest}`;
}

export function handleProfileRoutes(request: NextRequest, next: () => NextResponse | undefined) {
    const pathname = request.nextUrl.pathname;

    // Firefly addresses Lens profiles by bare local name (/profile/lens/foo), but external
    // link sources (NextID / Web3Bio / the Maskbook extension) emit full handles (foo.lens).
    if (pathname.startsWith('/profile/lens/')) {
        const pathArray = pathname.split('/');
        const handle = pathArray[3];
        if (handle?.endsWith('.lens')) {
            const destination = request.nextUrl.clone();
            pathArray[3] = handle.replace(/\.lens$/u, '');
            destination.pathname = pathArray.join('/');
            return NextResponse.redirect(destination, { status: 302 });
        }
    }

    // Redirect old /bets URLs to /prediction
    if (pathname.includes('/bets') && !pathname.includes('/prediction')) {
        const destination = request.nextUrl.clone();
        destination.pathname = pathname.replace('/bets', '/prediction');
        return NextResponse.redirect(destination, { status: 301 });
    }

    const parsedProfileUrl = parseProfileUrl(pathname);
    // the route id rewrites use; redirects keep the public URL (and its query)
    const routeId =
        parsedProfileUrl?.source === Source.Lens
            ? foldLensRouteId(parsedProfileUrl.id, request.nextUrl.searchParams)
            : parsedProfileUrl?.id;

    if (parsedProfileUrl?.category && isFollowCategory(parsedProfileUrl.category)) {
        const destination = request.nextUrl.clone();
        destination.pathname = urlcat(`/profile/:source/:id/relation/:category`, {
            ...parsedProfileUrl,
            id: routeId,
            source: resolveProfileSourceInURL(parsedProfileUrl.source),
        });
        return NextResponse.rewrite(destination, { request });
    }

    if (
        parsedProfileUrl?.category &&
        parsedProfileUrl.category === SocialProfileCategory.Feed &&
        isProfilePageSource(parsedProfileUrl.source) &&
        !request.nextUrl.searchParams.has('_internal')
    ) {
        const destination = request.nextUrl.clone();
        destination.pathname = urlcat(`/profile/:source/:id`, {
            source: resolveProfileSourceInURL(parsedProfileUrl.source),
            id: parsedProfileUrl.id,
        });
        return NextResponse.redirect(destination, { status: 302 });
    }

    if (
        !parsedProfileUrl?.category &&
        !!parsedProfileUrl?.source &&
        !!parsedProfileUrl.id &&
        isProfilePageSource(parsedProfileUrl.source)
    ) {
        const destination = request.nextUrl.clone();
        destination.pathname = urlcat(`/profile/:source/:id/:category`, {
            source: resolveProfileSourceInURL(parsedProfileUrl.source),
            id: routeId,
            category: isSocialSource(parsedProfileUrl.source)
                ? SocialProfileCategory.Feed
                : WalletProfileCategory.Transactions,
        });
        destination.searchParams.set('_internal', 'true');
        return NextResponse.rewrite(destination, { request });
    }

    // other Lens profile routes (e.g. /profile/lens/foo/replies?namespace=0x…)
    const foldedPathname = foldLensNamespace(pathname, request.nextUrl.searchParams);
    if (foldedPathname !== pathname) {
        const destination = request.nextUrl.clone();
        destination.pathname = foldedPathname;
        return NextResponse.rewrite(destination, { request });
    }

    return next();
}
