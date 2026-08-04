const tradingDateFormatterOptions: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
    minute: '2-digit',
    month: '2-digit',
    second: '2-digit',
    year: 'numeric',
};
const tradingDateFormatters = new Map<string, Intl.DateTimeFormat>();
const relativeTimeFormatters = new Map<string, Intl.RelativeTimeFormat>();

export function formatTradingDate(time: number, locale: string) {
    let formatter = tradingDateFormatters.get(locale);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(locale, tradingDateFormatterOptions);
        tradingDateFormatters.set(locale, formatter);
    }
    return formatter.format(new Date(time));
}

export function formatRelativeTime(time: number, locale: string, now = Date.now()) {
    const elapsedSeconds = Math.round((time - now) / 1_000);
    const intervals = [
        { limit: 60, seconds: 1, unit: 'second' },
        { limit: 60, seconds: 60, unit: 'minute' },
        { limit: 24, seconds: 3_600, unit: 'hour' },
        { limit: 7, seconds: 86_400, unit: 'day' },
        { limit: 5, seconds: 604_800, unit: 'week' },
        { limit: 12, seconds: 2_629_800, unit: 'month' },
        { limit: Number.POSITIVE_INFINITY, seconds: 31_557_600, unit: 'year' },
    ] as const;

    let value = elapsedSeconds;
    let unit: Intl.RelativeTimeFormatUnit = 'second';
    for (const interval of intervals) {
        value = Math.round(elapsedSeconds / interval.seconds);
        unit = interval.unit;
        if (Math.abs(value) < interval.limit) break;
    }

    let formatter = relativeTimeFormatters.get(locale);
    if (!formatter) {
        formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'always' });
        relativeTimeFormatters.set(locale, formatter);
    }
    return formatter.format(value, unit);
}
