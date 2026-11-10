import { FIREFLY_S3_URL, FIREFLY_STAMP_DEV_URL, FIREFLY_STAMP_URL } from '@dimensiondev/constants/static';

// Hosts the server-rendered Polymarket share card (/api/polymarket/share-image) may fetch images from.
// Exact hostnames, https only, so request params cannot point the server at arbitrary URLs (SSRF into
// private ranges). Extend the list when the share card gains a new image source.
const ALLOWED_IMAGE_PROXY_HOSTS = new Set<string>([
    // Polymarket market icons and team logos (gamma API `image` / `icon` / `logo` fields)
    'polymarket-upload.s3.us-east-2.amazonaws.com',
    'upload.wikimedia.org',
    // Twemoji PNGs used for emoji graphemes in the card text
    'cdn.jsdelivr.net',
    // Avatars: stamp (Firefly/Lens/Farcaster/wallet) and Firefly's own uploads
    new URL(FIREFLY_STAMP_URL).hostname,
    new URL(FIREFLY_STAMP_DEV_URL).hostname,
    new URL(FIREFLY_S3_URL).hostname,
]);

// Raster types only: they are re-encoded to PNG before rendering.
const ALLOWED_IMAGE_PROXY_CONTENT_TYPES = new Set<string>([
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'image/avif',
]);

/**
 * Parses a share-card image URL and returns it only when it is an https URL, carries no
 * userinfo or explicit port, and points at an allow-listed host. Returns null otherwise.
 */
export function parseImageProxyUrl(target: string | null | undefined): URL | null {
    if (!target) return null;

    let parsed: URL;
    try {
        parsed = new URL(target);
    } catch {
        return null;
    }

    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.port) return null;
    if (!ALLOWED_IMAGE_PROXY_HOSTS.has(parsed.hostname)) return null;

    return parsed;
}

/**
 * Normalizes an upstream `Content-Type` header to its media type (no parameters, lower-cased) and
 * returns it only when it is one of the allowed raster image types. Returns null otherwise.
 */
export function parseImageProxyContentType(contentType: string | null | undefined): string | null {
    if (!contentType) return null;

    const mediaType = contentType.split(';')[0].trim().toLowerCase();
    return ALLOWED_IMAGE_PROXY_CONTENT_TYPES.has(mediaType) ? mediaType : null;
}
