import { useFormatter, useLocale } from 'next-intl';

/** Names a 1-based month in the page language: "August" / "Aug", "8月". */
export function useMonthName() {
    const format = useFormatter();
    const isChinese = useLocale().startsWith('zh');
    return (month: number, style: 'long' | 'short' = 'long') =>
        format.dateTime(new Date(Date.UTC(2026, month - 1, 1)), {
            // Chinese spells the long form out (十一月); the short one is the usual 11月.
            month: isChinese ? 'short' : style,
            timeZone: 'UTC',
        });
}
