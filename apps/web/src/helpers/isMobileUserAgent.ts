/**
 * Server-side counterpart of IS_MOBILE_DEVICE for a request's User-Agent header.
 * iPadOS 13+ Safari reports itself as a Mac and is not recognized; nothing on the
 * server can tell it apart, and misreading a phone as desktop only costs the
 * fallback the check guards, never the feature.
 */
export function isMobileUserAgent(userAgent: string | null | undefined) {
    if (!userAgent) return false;
    return /android|iphone|ipad|ipod/i.test(userAgent);
}
