// @ts-expect-error -- TS7's NodeNext resolution can't find next/server's types without an exports map (see apps/hotpot/src/app/layout.tsx for the same issue with next/font/google).
import type { NextRequest } from 'next/server';
// @ts-expect-error -- TS7's NodeNext resolution can't find next/server's types without an exports map (see the import above).
import { NextResponse } from 'next/server';

import { isValidLocale, resolveActivityLocale } from '#/i18n/locale.js';

export function middleware(request: NextRequest) {
    const cookieLocale = request.cookies.get('locale')?.value;

    if (cookieLocale && isValidLocale(cookieLocale)) {
        return NextResponse.next();
    }

    const acceptLanguage = request.headers.get('Accept-Language');
    const headerLang = acceptLanguage?.split(',')[0];
    const detectedLocale = resolveActivityLocale(headerLang ?? undefined);

    const response = NextResponse.next();
    response.cookies.set('locale', detectedLocale, {
        path: '/',
        maxAge: 31536000,
    });

    return response;
}

export const config = {
    matcher: ['/((?!api|_next/static|_next/image|favicon.ico|assets).*)'],
};
