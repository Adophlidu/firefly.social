/**
 * Client-safe i18n primitives — deliberately catalog-free.
 * Do NOT statically import compiled catalogs (`#/locales/...`) here: this module
 * is part of every client bundle via LinguiClientProvider, and importing catalogs
 * would ship all locales to every visitor. Server code that needs every catalog
 * statically should import '#/i18n/server.js' instead.
 */
import { Locale } from '@dimensiondev/enums';
import { type I18n, i18n as i18nCore, type Messages, setupI18n } from '@lingui/core';

export function resolveLocale(locale: string): Locale {
    return Object.values(Locale).includes(locale as Locale) ? (locale as Locale) : Locale.en;
}

export function createI18nInstance(locale: Locale, messages: Messages): I18n {
    return setupI18n({
        locale,
        locales: [locale],
        messages: { [locale]: messages },
    });
}

/** Activate the module-scope @lingui/core singleton so `t`/`msg` macros resolve outside React too. */
export function activateI18n(locale: Locale, i18n: I18n): I18n {
    i18nCore.loadAndActivate({
        locale,
        locales: [locale],
        messages: i18n.messages,
    });

    return i18n;
}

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
