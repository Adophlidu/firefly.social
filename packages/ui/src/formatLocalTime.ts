/** An instant as the viewer's local date and time. Plain text, for surfaces that render outside React too. */
export function formatLocalTime(instant: Date, locale: string): string {
    return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short',
    }).format(instant);
}
