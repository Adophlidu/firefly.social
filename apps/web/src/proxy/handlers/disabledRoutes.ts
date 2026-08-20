import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { type NextRequest, NextResponse } from 'next/server.js';

import { FEATURE_FLAGS } from '#/constants/featureFlags.js';

export function handleDisabledRoutes(request: NextRequest) {
    const pathname = stripLocalePathname(request.nextUrl.pathname);
    const isDisabled =
        (!FEATURE_FLAGS.messages && pathname === '/messages') ||
        (!FEATURE_FLAGS.perpetuals && (pathname === '/perpetuals' || pathname.startsWith('/perpetuals/'))) ||
        (envs.external.NEXT_PUBLIC_CHAT !== STATUS.Enabled && (pathname === '/chat' || pathname.startsWith('/chat/')));

    if (!isDisabled) return;

    return new NextResponse(null, { status: 404 });
}
