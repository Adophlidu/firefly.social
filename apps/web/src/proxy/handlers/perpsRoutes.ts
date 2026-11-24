import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { type NextRequest, NextResponse } from 'next/server.js';

// The Perps tab of wallet profiles moved to its own page.
const WALLET_PROFILE_PERPS_RE = /^\/profile\/wallet\/([^/]+)\/perps\/?$/;

export function handlePerpsRoutes(request: NextRequest) {
    const pathname = stripLocalePathname(request.nextUrl.pathname);
    const walletPerps = pathname.match(WALLET_PROFILE_PERPS_RE);
    if (walletPerps) {
        const destination = new URL(request.url);
        const localePrefix = request.nextUrl.pathname.slice(0, request.nextUrl.pathname.length - pathname.length);
        destination.pathname = `${localePrefix}/perps/profile/${walletPerps[1]}`;
        return NextResponse.redirect(destination, 308);
    }
    if (pathname === '/perpetuals' || pathname === '/perpetuals/') {
        const destination = new URL(request.url);
        destination.pathname = `${request.nextUrl.pathname.replace(/\/$/, '')}/BTC`;
        return NextResponse.redirect(destination, 308);
    }

    const match = pathname.match(/^\/perpetuals\/([^/]+)\/?$/);
    if (!match) return undefined;

    let coin: string;
    try {
        coin = decodeURIComponent(match[1]);
    } catch {
        return new NextResponse(null, { status: 404 });
    }

    if (coin.toUpperCase().endsWith('-USDC')) return new NextResponse(null, { status: 404 });
    return undefined;
}
