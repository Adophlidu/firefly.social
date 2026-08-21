const INTERVALS = [
    { limit: 60, seconds: 1, unit: 'second' },
    { limit: 60, seconds: 60, unit: 'minute' },
    { limit: 24, seconds: 3_600, unit: 'hour' },
    { limit: 7, seconds: 86_400, unit: 'day' },
    { limit: 5, seconds: 604_800, unit: 'week' },
    { limit: 12, seconds: 2_629_800, unit: 'month' },
    { limit: Number.POSITIVE_INFINITY, seconds: 31_557_600, unit: 'year' },
] as const satisfies ReadonlyArray<{ limit: number; seconds: number; unit: Intl.RelativeTimeFormatUnit }>;

const formatters = new Map<string, Intl.RelativeTimeFormat>();

export interface FormatRelativeTimeOptions {
    locale?: string;
    now?: number;
}

/**
 * Short relative label ("2 hours ago", "3天前") for a timestamp.
 */
export function formatRelativeTime(date: string | number | Date, options: FormatRelativeTimeOptions = {}): string {
    const { locale = 'en', now = Date.now() } = options;
    const time = new Date(date).getTime();
    if (!Number.isFinite(time) || !Number.isFinite(now)) return '';

    const elapsedSeconds = Math.round((time - now) / 1_000);

    let value = elapsedSeconds;
    let unit: Intl.RelativeTimeFormatUnit = 'second';
    for (const interval of INTERVALS) {
        value = Math.round(elapsedSeconds / interval.seconds);
        unit = interval.unit;
        if (Math.abs(value) < interval.limit) break;
    }

    if (!Number.isFinite(value)) return '';

    let formatter = formatters.get(locale);
    if (!formatter) {
        formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'always' });
        formatters.set(locale, formatter);
    }

    return formatter.format(value, unit);
}
