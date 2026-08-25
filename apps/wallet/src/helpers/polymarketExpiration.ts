export enum BetLimitExpirationRule {
    /** Good Till Cancel — order remains open until filled or canceled. */
    GTC = 'GTC',
    /** Immediate or Cancel — any unfilled amount is canceled. */
    IOC = 'IOC',
    /** Order expires at the next 12:00 AM America/New_York. */
    DAY_ET = 'DAY_ET',
}

/**
 * Order lifetime sent to `createLimitOrder`. The backend currently accepts
 * GTC | DAY_ET (Mask-X-Backend d566538b); IOC is kept type-complete until the
 * backend ships it (FW-8119).
 */
export type PolymarketLimitOrderType = 'GTC' | 'IOC' | 'DAY_ET';

/** Ordered as displayed in the expiration picker. */
export const BET_LIMIT_EXPIRATION_RULES: BetLimitExpirationRule[] = [
    BetLimitExpirationRule.GTC,
    BetLimitExpirationRule.IOC,
    BetLimitExpirationRule.DAY_ET,
];

/**
 * Rules the backend createLimitOrder currently rejects, so the picker grays
 * them out and deep links fall back to GTC. Remove IOC from here when the
 * backend whitelist accepts it (FW-8119).
 */
export const PENDING_BACKEND_EXPIRATION_RULES: ReadonlySet<BetLimitExpirationRule> = new Set([
    BetLimitExpirationRule.IOC,
]);

const EXPIRATION_ET_TIME_ZONE = 'America/New_York';
/**
 * The CLOB/SDK requires expiration >= now + 180s (Mask-X-Backend polymarket_time.util).
 * The client adds a small margin so an order computed right at the boundary still
 * satisfies the backend's own clock by the time the request arrives.
 */
const EXPIRATION_MIN_BUFFER_MS = 180_000 + 15_000;

/**
 * Resolve a wall-clock time in `timeZone` to its UTC instant (ms).
 *
 * Two-pass offset convergence: format the current guess back into the zone and
 * correct by the offset diff. US DST shifts at 2 AM, so an ET midnight always
 * exists and this converges within two passes.
 */
export function zonedTimeToUtcMs(
    year: number,
    month: number,
    day: number,
    hour: number,
    minute: number,
    second: number,
    timeZone: string,
): number {
    const wallMs = Date.UTC(year, month - 1, day, hour, minute, second);
    const dtf = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    });
    let guess = wallMs;
    for (let pass = 0; pass < 2; pass += 1) {
        const parts = Object.fromEntries(
            dtf
                .formatToParts(new Date(guess))
                .filter((p) => p.type !== 'literal')
                .map((p) => [p.type, p.value]),
        ) as Record<string, string>;
        const asZoneMs = Date.UTC(
            Number(parts.year),
            Number(parts.month) - 1,
            Number(parts.day),
            Number(parts.hour),
            Number(parts.minute),
            Number(parts.second),
        );
        if (asZoneMs === wallMs) return guess;
        guess = wallMs - (asZoneMs - guess);
    }

    throw new Error(`Failed to resolve wall-clock time in ${timeZone}`);
}

/**
 * Next 12:00 AM America/New_York as unix seconds (DST-safe).
 * Mirrors the backend guard (with drift margin): if the target is too close
 * to now, roll +1 day.
 * Returns null when the computation fails (caller should abort the order).
 */
export function nextMidnightEtUnixSeconds(nowMs: number = Date.now()): number | null {
    try {
        const parts = Object.fromEntries(
            new Intl.DateTimeFormat('en-US', {
                timeZone: EXPIRATION_ET_TIME_ZONE,
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            })
                .formatToParts(new Date(nowMs))
                .filter((p) => p.type !== 'literal')
                .map((p) => [p.type, p.value]),
        ) as Record<string, string>;
        const year = Number(parts.year);
        const month = Number(parts.month);
        const day = Number(parts.day);
        // Date.UTC normalizes day overflow, so day + 1 / day + 2 are safe.
        let targetMs = zonedTimeToUtcMs(year, month, day + 1, 0, 0, 0, EXPIRATION_ET_TIME_ZONE);
        if (targetMs < nowMs + EXPIRATION_MIN_BUFFER_MS) {
            targetMs = zonedTimeToUtcMs(year, month, day + 2, 0, 0, 0, EXPIRATION_ET_TIME_ZONE);
        }
        return Math.floor(targetMs / 1000);
    } catch {
        return null;
    }
}

const expirationDateFormatters = new Map<string, Intl.DateTimeFormat>();
const expirationDateFormatterOptions: Intl.DateTimeFormatOptions = {
    timeZone: EXPIRATION_ET_TIME_ZONE,
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
};

/**
 * e.g. "Aug 13, 12:00 AM". Callers append the literal " ET" — never
 * `timeZoneName`, which would print EDT/EST instead of the spec's "ET".
 */
export function formatExpirationEtDate(unixSeconds: number, locale: string) {
    let formatter = expirationDateFormatters.get(locale);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(locale, expirationDateFormatterOptions);
        expirationDateFormatters.set(locale, formatter);
    }
    return formatter.format(new Date(unixSeconds * 1000));
}

/** Exact analytics literals (single source for the buy/sell click payloads). */
export function expirationRuleToAnalyticsValue(rule: BetLimitExpirationRule) {
    switch (rule) {
        case BetLimitExpirationRule.IOC:
            return 'Immediate or Cancel';
        case BetLimitExpirationRule.DAY_ET:
            return '12am ET';
        case BetLimitExpirationRule.GTC:
            return 'Good Till Cancel';
    }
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
