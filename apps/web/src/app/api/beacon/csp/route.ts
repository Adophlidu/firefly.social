import { compose } from '@dimensiondev/utils/compose';
import type { NextRequest } from 'next/server.js';

import { isCspReportContentType, parseCspReports } from '#/helpers/parseCspReports.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { logger } from '#/libs/Logger.js';

// Target of `report-uri` / `report-to` in apps/web/src/proxy/handlers/cspHandler.ts.
// Unauthenticated by design (browsers POST here without credentials), so the body is
// size-capped and reduced to a compact summary before it reaches the logs.
const MAX_BODY_BYTES = 64 * 1024;

export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    if (!isCspReportContentType(request.headers.get('content-type'))) {
        return new Response(null, { status: 415 });
    }

    const contentLength = Number(request.headers.get('content-length'));
    if (contentLength > MAX_BODY_BYTES) {
        return new Response(null, { status: 413 });
    }

    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
        return new Response(null, { status: 413 });
    }

    for (const report of parseCspReports(text)) {
        logger.warn('CSP violation', report);
    }

    return new Response(null, { status: 204 });
});
