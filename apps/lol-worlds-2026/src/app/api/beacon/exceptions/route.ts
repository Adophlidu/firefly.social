import { EXCEPTION_TRACKER_URL } from '@dimensiondev/constants/static';
import { envs } from '@dimensiondev/envs/lol-worlds-2026';
import { isExceptionTrackerEnabled } from '@dimensiondev/exception-tracker';
import { createErrorResponseJson, createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';

// sendBeacon caps a report at 64 KB, so anything larger is not a legitimate report.
const MAX_BODY_BYTES = 256 * 1024;

// The only headers passed on to the tracker: sendBeacon always sends same-origin
// cookies, so forwarding more would hand the session cookies to the upstream.
const FORWARDED_HEADERS = ['content-type', 'user-agent', 'accept-language'];

/**
 * Forwards browser exception beacons to the exception tracker. Served under the
 * basePath (`/lol-worlds-iframe/api/beacon/exceptions`) on the standalone
 * domain; the embedded iframe never reaches it (it uses apps/web's route).
 */
export async function POST(request: NextRequest): Promise<Response> {
    try {
        // A missing key must not throw — failed beacons would only add noise.
        const apiKey = envs.internal.FIREFLY_EXCEPTION_TRACKER_API_KEY;
        if (!apiKey || !isExceptionTrackerEnabled()) return createSuccessResponseJson({ queued: false });

        const declaredLength = Number(request.headers.get('content-length'));
        if (declaredLength > MAX_BODY_BYTES) return createErrorResponseJson('Payload too large', { status: 413 });

        const body = await request.arrayBuffer();
        if (body.byteLength > MAX_BODY_BYTES) return createErrorResponseJson('Payload too large', { status: 413 });

        const headers = new Headers();
        for (const name of FORWARDED_HEADERS) {
            const value = request.headers.get(name);
            if (value) headers.set(name, value);
        }
        if (!headers.has('content-type')) headers.set('content-type', 'application/json');
        headers.set('x-api-key', apiKey);

        const response = await fetch(`${EXCEPTION_TRACKER_URL}/api/exceptions`, {
            method: 'POST',
            headers,
            body,
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Upstream tracker error: ${response.status} - ${errorText}`);
        }

        return createSuccessResponseJson({ queued: true });
    } catch (error) {
        console.error('[api/beacon/exceptions]', error);
        return createErrorResponseJson('Internal error', { status: 500 });
    }
}
