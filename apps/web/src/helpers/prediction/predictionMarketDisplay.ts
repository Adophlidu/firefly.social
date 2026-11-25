import dayjs from 'dayjs';

/** How long after its start date a market still carries the NEW tag. */
const NEW_MARKET_HOURS = 24;

/**
 * Formats an outcome price (0–1) as cents with one decimal, e.g. "0.899" → "89.9¢".
 * Missing or out-of-range prices fall back to "50¢", the even-odds placeholder the
 * market list has always shown for a market without a quote.
 */
export function formatOutcomePriceCents(price: string | null | undefined): string {
    if (!price) return '50¢';

    const numPrice = Number.parseFloat(price);
    if (Number.isNaN(numPrice) || numPrice < 0 || numPrice > 1) return '50¢';

    const cents = (Math.floor(numPrice * 1000) / 10).toFixed(1);
    return `${cents}¢`;
}

/** Whether a market that started at `startDate` is younger than a day at `now`. */
export function isNewPredictionMarket(startDate: string | null | undefined, now = Date.now()): boolean {
    if (!startDate) return false;

    const startTime = new Date(startDate).getTime();
    if (Number.isNaN(startTime)) return false;

    const hoursSinceStart = dayjs(now).diff(dayjs(startTime), 'hour', true);
    return hoursSinceStart >= 0 && hoursSinceStart < NEW_MARKET_HOURS;
}
