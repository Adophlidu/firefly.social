/** Browser IANA zone for year-review peak hours and months; UTC when the runtime has none. */
export function browserTimeZone() {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
        return 'UTC';
    }
}
