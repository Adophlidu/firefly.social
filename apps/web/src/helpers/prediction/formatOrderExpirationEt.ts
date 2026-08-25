const EXPIRATION_ET_TIME_ZONE = 'America/New_York';

const expirationDateFormatters = new Map<string, Intl.DateTimeFormat>();
const expirationDateFormatterOptions: Intl.DateTimeFormatOptions = {
    timeZone: EXPIRATION_ET_TIME_ZONE,
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
};

/**
 * e.g. "Aug 25, 12:00 AM". Callers append the literal " ET" — never
 * `timeZoneName`, which would print EDT/EST instead of the spec's "ET".
 * Mirrors apps/wallet formatExpirationEtDate (apps cannot import each other).
 */
export function formatOrderExpirationEt(unixSeconds: number, locale: string) {
    let formatter = expirationDateFormatters.get(locale);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(locale, expirationDateFormatterOptions);
        expirationDateFormatters.set(locale, formatter);
    }
    return formatter.format(new Date(unixSeconds * 1000));
}

/**
 * When an open order expires, in unix seconds. Prefers the backend's enriched
 * `expires_at`; falls back to the CLOB `expiration` field ('0' means the order
 * never expires, e.g. GTC). Returns undefined when the order has no expiry.
 */
export function resolveOpenOrderExpiresAt(order: {
    expires_at?: number;
    expiration?: string | number;
}): number | undefined {
    if (typeof order.expires_at === 'number' && order.expires_at > 0) return order.expires_at;
    const expiration = Number(order.expiration);
    return Number.isFinite(expiration) && expiration > 0 ? expiration : undefined;
}
