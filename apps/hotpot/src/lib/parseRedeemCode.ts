const REDEEM_URL = 'https://firefly.social/haidilaoredeem';

/** The URL encoded in a winner's voucher QR: `https://firefly.social/haidilaoredeem?code=<code>`. */
export function buildRedeemUrl(code: string): string {
    return `${REDEEM_URL}?code=${encodeURIComponent(code)}`;
}

/** Extract a 6-char voucher code from a redeem QR payload or raw text. */
export function parseRedeemCode(raw: string): string | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;

    // Full redeem URL: …/haidilaoredeem?code={code} or the legacy …/haidilaoredeem/{code}.
    try {
        const url = new URL(trimmed);
        const fromQuery = url.searchParams.get('code')?.replace(/[^a-zA-Z0-9]/g, '');
        if (fromQuery && fromQuery.length >= 4 && fromQuery.length <= 12) return fromQuery.toUpperCase();
        const match = url.pathname.match(/\/haidilaoredeem\/([^/]+)\/?$/i);
        if (match?.[1]) {
            const fromPath = decodeURIComponent(match[1]).replace(/[^a-zA-Z0-9]/g, '');
            if (fromPath.length >= 4 && fromPath.length <= 12) return fromPath.toUpperCase();
        }
    } catch {
        // Not a URL — fall through to raw-code handling.
    }

    // Path-only or trailing segment.
    const pathMatch = trimmed.match(/haidilaoredeem\/([a-zA-Z0-9]+)/i);
    if (pathMatch?.[1]) return pathMatch[1].toUpperCase();

    // Bare code (API docs: 6-char; allow a small range for future formats).
    const bare = trimmed.replace(/[^a-zA-Z0-9]/g, '');
    if (bare.length >= 4 && bare.length <= 12) return bare.toUpperCase();

    return null;
}
