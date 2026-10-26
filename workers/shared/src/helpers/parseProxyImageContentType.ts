const OCTET_STREAM = 'application/octet-stream';

/**
 * Picks the `Content-Type` an image proxy may serve for an upstream response.
 *
 * Image types pass through; a missing or `application/octet-stream` type falls back to
 * `application/octet-stream` (some CDNs store images untyped). Anything else returns null so
 * the proxy cannot launder HTML or script under its own origin.
 */
export function parseProxyImageContentType(contentType: string | null | undefined): string | null {
    const mediaType = contentType?.split(';')[0].trim().toLowerCase();
    if (!mediaType || mediaType === OCTET_STREAM) return OCTET_STREAM;
    return /^image\/[\w.+-]+$/.test(mediaType) ? mediaType : null;
}
