import { addDays } from 'date-fns';

// allowedDates covers about two months, so this bounds the scan without missing any
const MAX_SCAN_DAYS = 100;

/**
 * The nearest day before (`-1`) or after (`1`) `date` whose locale date string is in
 * `allowedDates`, or `null` when there is none.
 */
export function findAdjacentAllowedDate(date: Date, allowedDates: string[], direction: 1 | -1): Date | null {
    if (!allowedDates.length) return null;
    const allowed = new Set(allowedDates);
    for (let i = 1; i <= MAX_SCAN_DAYS; i += 1) {
        const day = addDays(date, i * direction);
        if (allowed.has(day.toLocaleDateString())) return day;
    }
    return null;
}
