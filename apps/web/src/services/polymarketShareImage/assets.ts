import { Transformer } from '@napi-rs/image';

import { parseImageProxyContentType, parseImageProxyUrl } from '#/helpers/imageProxy.js';

const UPSTREAM_TIMEOUT_MS = 10_000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

async function readLimited(response: Response): Promise<Buffer | null> {
    if (!response.body) return null;
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > MAX_IMAGE_BYTES) {
            await reader.cancel();
            return null;
        }
        chunks.push(value);
    }
    return Buffer.concat(chunks);
}

/** Wraps PNG bytes in a data URI. */
export function toPngDataUri(png: Buffer): string {
    return `data:image/png;base64,${png.toString('base64')}`;
}

/**
 * Fetches an allow-listed remote image and re-encodes it as PNG bytes, so resvg (which has no WebP /
 * AVIF decoder) can rasterize it. Only https URLs on the hosts in `imageProxy.ts`, no redirects, a
 * fixed timeout and byte cap. Returns null on any failure; the card then renders its fallback.
 */
export async function fetchImageAsPng(url: string): Promise<Buffer | null> {
    const target = parseImageProxyUrl(url);
    if (!target) return null;

    try {
        const response = await fetch(target, { redirect: 'error', signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
        if (!response.ok) return null;
        if (!parseImageProxyContentType(response.headers.get('content-type'))) return null;
        if (Number(response.headers.get('content-length')) > MAX_IMAGE_BYTES) return null;

        const buffer = await readLimited(response);
        if (!buffer) return null;
        return await new Transformer(buffer).png();
    } catch {
        return null;
    }
}

/** {@link fetchImageAsPng} as a PNG data URI for satori `<img>` sources. */
export async function fetchImageAsDataUri(url: string | undefined): Promise<string | null> {
    if (!url) return null;
    const png = await fetchImageAsPng(url);
    return png ? toPngDataUri(png) : null;
}
