import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { type NextRequest, NextResponse } from 'next/server.js';

import { FEATURE_FLAGS } from '#/constants/featureFlags.js';

export function handleDisabledRoutes(request: NextRequest) {
    const pathname = stripLocalePathname(request.nextUrl.pathname);
    const isDmEnabled = FEATURE_FLAGS.messages;
    const isDisabled =
        // `/messages` embeds the standalone DM app, so one flag gates the page and the rewrite it
        // loads alike.
        (!isDmEnabled && pathname === '/messages') ||
        (!FEATURE_FLAGS.perpetuals && (pathname === '/perpetuals' || pathname.startsWith('/perpetuals/'))) ||
        (!FEATURE_FLAGS.cards && (pathname === '/cards' || pathname.startsWith('/cards/'))) ||
        (envs.external.NEXT_PUBLIC_CHAT !== STATUS.Enabled &&
            (pathname === '/chat' || pathname.startsWith('/chat/'))) ||
        // The /dm-iframe rewrite points at firefly-social-dm.firefly.social;
        // 404 the proxy path until the flag is on rather than proxying to nothing.
        (!isDmEnabled && (pathname === '/dm-iframe' || pathname.startsWith('/dm-iframe/')));

    if (!isDisabled) return;

    return new NextResponse(null, { status: 404 });
}
