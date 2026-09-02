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
        (envs.external.NEXT_PUBLIC_CHAT !== STATUS.Enabled &&
            (pathname === '/chat' || pathname.startsWith('/chat/'))) ||
        // The /dm-iframe rewrite points at a dm.firefly.social deployment that does not exist
        // yet; 404 the proxy path until the flag is turned on rather than proxying to nothing.
        (envs.external.NEXT_PUBLIC_DM !== STATUS.Enabled &&
            (pathname === '/dm-iframe' || pathname.startsWith('/dm-iframe/')));

    if (!isDisabled) return;

    return new NextResponse(null, { status: 404 });
}
