import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { type NextRequest, NextResponse } from 'next/server.js';

import { FEATURE_FLAGS } from '#/constants/featureFlags.js';

export function handleDisabledRoutes(request: NextRequest) {
    const pathname = stripLocalePathname(request.nextUrl.pathname);
    const isDmEnabled = envs.external.NEXT_PUBLIC_DM === STATUS.Enabled;
    const isDisabled =
        // `/messages` serves the standalone DM app when NEXT_PUBLIC_DM is on and the legacy in-app
        // implementation when NEXT_PUBLIC_PERPS_DM is; it is only gone when neither is enabled.
        (!FEATURE_FLAGS.messages && !isDmEnabled && pathname === '/messages') ||
        (!FEATURE_FLAGS.perpetuals && (pathname === '/perpetuals' || pathname.startsWith('/perpetuals/'))) ||
        (envs.external.NEXT_PUBLIC_CHAT !== STATUS.Enabled &&
            (pathname === '/chat' || pathname.startsWith('/chat/'))) ||
        // The /dm-iframe rewrite points at firefly-social-dm.firefly.social;
        // 404 the proxy path until the flag is on rather than proxying to nothing.
        (!isDmEnabled && (pathname === '/dm-iframe' || pathname.startsWith('/dm-iframe/')));

    if (!isDisabled) return;

    return new NextResponse(null, { status: 404 });
}
