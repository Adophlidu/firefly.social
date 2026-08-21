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

export function formatTradingDate(time: number, locale: string) {
    let formatter = tradingDateFormatters.get(locale);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(locale, tradingDateFormatterOptions);
        tradingDateFormatters.set(locale, formatter);
    }
    return formatter.format(new Date(time));
}
