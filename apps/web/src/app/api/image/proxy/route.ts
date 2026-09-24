import { CACHE_AGE_INDEFINITE_ON_DISK } from '@dimensiondev/constants/static';
import { compose } from '@dimensiondev/utils/compose';
import { createErrorResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';

import { parseImageProxyContentType, parseImageProxyUrl } from '#/helpers/imageProxy.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';

const UPSTREAM_TIMEOUT_MS = 10_000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function errorResponse(message: string, status: number) {
    const response = createErrorResponseJson(message, { status });
    response.headers.set('Cache-Control', 'no-store');
    return response;
}

// Errors the stream once more than `maxBytes` have passed through, so an upstream that lies about
// (or omits) content-length still cannot push an unbounded body through the proxy.
function limitBytes(maxBytes: number) {
    let received = 0;
    return new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
            received += chunk.byteLength;
            if (received > maxBytes) {
                controller.error(new Error('Image exceeds the size limit'));
                return;
            }
            controller.enqueue(chunk);
        },
    });
}

/**
 * Same-origin image proxy for client-side canvas rendering (the Polymarket share image).
 *
 * The share card is rasterized in the browser via `<img crossOrigin> → <canvas>`, which requires the
 * source to be CORS-enabled — Polymarket market icons / team logos live on S3/CDN hosts that omit the
 * `Access-Control-Allow-Origin` header, so a direct load taints the canvas and the image drops out.
 * Streaming the bytes back through this same-origin route sidesteps CORS entirely (and works in dev,
 * where `next/image` optimization is disabled).
 *
 * It is deliberately not a general-purpose proxy: only https URLs on the allow-listed hosts in
 * `imageProxy.ts`, no redirects, raster image types only, a fixed timeout and byte cap, and fixed
 * response headers (the upstream cannot control our CDN caching or make the bytes render as a page).
 */
export const GET = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const target = parseImageProxyUrl(request.nextUrl.searchParams.get('url'));
    if (!target) return errorResponse('Invalid or disallowed url', 400);

    let response: Response;
    try {
        response = await fetch(target, {
            redirect: 'error',
            signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        });
    } catch {
        // redirect, timeout or network failure
        return errorResponse('Unable to access the image', 502);
    }

    if (!response.ok || !response.body) return errorResponse('Unable to access the image', 502);

    const contentType = parseImageProxyContentType(response.headers.get('content-type'));
    if (!contentType) return errorResponse('Not a supported image', 502);

    const contentLength = Number(response.headers.get('content-length'));
    if (contentLength > MAX_IMAGE_BYTES) return errorResponse('Image exceeds the size limit', 502);

    return new Response(response.body.pipeThrough(limitBytes(MAX_IMAGE_BYTES)), {
        headers: {
            'Content-Type': contentType,
            'Cache-Control': CACHE_AGE_INDEFINITE_ON_DISK,
            'X-Content-Type-Options': 'nosniff',
            'Cross-Origin-Resource-Policy': 'same-origin',
            // Ignored by <img> loads; stops the bytes rendering as a document when opened top-level.
            'Content-Disposition': 'attachment',
        },
    });
});
