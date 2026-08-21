const INTERVALS = [
    { limit: 60, seconds: 1, unit: 'second' },
    { limit: 60, seconds: 60, unit: 'minute' },
    { limit: 24, seconds: 3_600, unit: 'hour' },
    { limit: 7, seconds: 86_400, unit: 'day' },
    { limit: 5, seconds: 604_800, unit: 'week' },
    { limit: 12, seconds: 2_629_800, unit: 'month' },
    { limit: Number.POSITIVE_INFINITY, seconds: 31_557_600, unit: 'year' },
] as const satisfies ReadonlyArray<{ limit: number; seconds: number; unit: Intl.RelativeTimeFormatUnit }>;

const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/**
 * Short relative label ("2h ago", "yesterday") for a session's last-updated
 * timestamp, so the History Panel can show it without pulling in dayjs.
 */
export function formatRelativeTime(date: string | number | Date, now: number = Date.now()): string {
    const time = new Date(date).getTime();
    if (Number.isNaN(time)) return '';

    const elapsedSeconds = Math.round((time - now) / 1_000);

    let value = elapsedSeconds;
    let unit: Intl.RelativeTimeFormatUnit = 'second';
    for (const interval of INTERVALS) {
        value = Math.round(elapsedSeconds / interval.seconds);
        unit = interval.unit;
        if (Math.abs(value) < interval.limit) break;
    }

    return formatter.format(value, unit);
}
