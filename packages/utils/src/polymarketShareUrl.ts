export interface PolymarketShareUrlOptions {
    /**
     * Origin the share link points at. apps/web passes its deployment-aware `SITE_URL`, apps/wallet
     * passes the hard-coded `SITE_URL_OFFICIAL` — the choice stays in the apps, never here.
     */
    baseUrl: string;
    /** Sharer UID carried as `?sid=`; the param is omitted when it is absent. */
    sharerUid?: string;
}

function appendSid(url: string, sharerUid?: string) {
    return sharerUid ? `${url}?sid=${encodeURIComponent(sharerUid)}` : url;
}

/**
 * Trailing slashes are dropped so a base URL with one produces a single separator, matching the
 * `urlcat` join apps/web used before this helper was shared.
 */
function joinBase(baseUrl: string, path: string) {
    return `${baseUrl.replace(/\/+$/, '')}${path}`;
}

/** FW-7696 — market detail link encoded into the single-position QR code. */
export function buildPolymarketEventShareUrl(eventSlug: string, options: PolymarketShareUrlOptions): string {
    return appendSid(
        joinBase(options.baseUrl, `/polymarket/event/${encodeURIComponent(eventSlug)}`),
        options.sharerUid,
    );
}

/** FW-7696 — wallet profile link encoded into the multi-winnings QR code. */
export function buildPolymarketProfileShareUrl(proxyAddress: string, options: PolymarketShareUrlOptions): string {
    return appendSid(
        joinBase(options.baseUrl, `/polymarket/profile/${encodeURIComponent(proxyAddress)}`),
        options.sharerUid,
    );
}
