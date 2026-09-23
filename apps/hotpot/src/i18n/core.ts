import { Locale } from '@dimensiondev/enums';

/** Best-effort match of browser language tags (e.g. `navigator.languages`) against our supported locales. */
export function matchSupportedLocale(tags: readonly string[]): Locale | null {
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
