import { EXCEPTION_TRACKER_URL } from '@dimensiondev/constants/static';
import { envs } from '@dimensiondev/envs/web';
import { isExceptionTrackerEnabled } from '@dimensiondev/exception-tracker';
import { compose } from '@dimensiondev/utils/compose';
import { createErrorResponseJson, createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';
import urlcat from 'urlcat';

import { pickForwardedBeaconHeaders } from '#/helpers/pickForwardedBeaconHeaders.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';

// sendBeacon caps a report at 64 KB, so anything larger is not a legitimate report.
const MAX_BODY_BYTES = 256 * 1024;

export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    if (!isExceptionTrackerEnabled()) {
        return createSuccessResponseJson({ queued: false });
    }

    const apiKey = envs.internal.FIREFLY_EXCEPTION_TRACKER_API_KEY;
    if (!apiKey) throw new Error('Exception tracker API key is not configured');

    const declaredLength = Number(request.headers.get('content-length'));
    if (declaredLength > MAX_BODY_BYTES) return createErrorResponseJson('Payload too large', { status: 413 });

    const body = await request.arrayBuffer();
    if (body.byteLength > MAX_BODY_BYTES) return createErrorResponseJson('Payload too large', { status: 413 });

    const headers = pickForwardedBeaconHeaders(request.headers);
    headers.set('x-api-key', apiKey);

    const response = await fetch(urlcat(EXCEPTION_TRACKER_URL, '/api/exceptions'), {
        method: 'POST',
        headers,
        body,
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Upstream tracker error: ${response.status} - ${errorText}`);
    }

    return createSuccessResponseJson({ queued: true });
});
