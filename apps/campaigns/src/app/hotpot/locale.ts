import { Locale } from '@dimensiondev/enums';

/** The page's own language choice, which wins over the one shared with firefly.social. */
export const HOTPOT_LOCALE_COOKIE = 'hotpot-locale';

/** Best-effort match of language tags (cookie values or `Accept-Language`) against our supported locales. */
function matchSupportedLocale(tags: readonly string[]): Locale | null {
    const supported = Object.values(Locale);

    for (const tag of tags) {
        const exact = supported.find((locale) => locale.toLowerCase() === tag.toLowerCase());
        if (exact) return exact;

        const primary = tag.split('-')[0]?.toLowerCase();
        if (primary === 'zh') {
            // Bare "zh" or region-only tags (zh-SG, zh-CN, zh-TW) lack the script subtag our locale set keys on.
            const isTraditionalRegion = /-(tw|hk|mo)$/i.test(tag);
            return isTraditionalRegion ? Locale.zhHant : Locale.zhHans;
        }
        const match = supported.find((locale) => locale.toLowerCase().startsWith(`${primary}-`) || locale === primary);
        if (match) return match;
    }

    return null;
}

/** This page ships six languages, so it resolves its own instead of using the three shared ones. */
export function resolveHotpotLocale(cookieValues: Array<string | undefined>, acceptLanguage: string | null): Locale {
    const accepted = (acceptLanguage ?? '').split(',').map((tag) => tag.split(';')[0].trim());
    const tags = [...cookieValues, ...accepted].filter((tag): tag is string => !!tag);
    return matchSupportedLocale(tags) ?? Locale.en;
}
