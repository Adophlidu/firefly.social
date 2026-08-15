import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { type NextRequest, NextResponse } from 'next/server.js';

export function handlePerpsRoutes(request: NextRequest) {
    const pathname = stripLocalePathname(request.nextUrl.pathname);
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
