const REDEEM_URL = 'https://firefly.social/haidilaoredeem';

/** The URL encoded in a winner's voucher QR: `https://firefly.social/haidilaoredeem?code=<code>`. */
export function buildRedeemUrl(code: string): string {
    return `${REDEEM_URL}?code=${encodeURIComponent(code)}`;
}
