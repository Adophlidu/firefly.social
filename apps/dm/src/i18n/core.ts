/**
 * Catalog-free i18n primitives. Deliberately does NOT import `#/locales/...`, so this
 * module stays importable before `lingui compile` has run (tests, tooling), and so the
 * catalogs stay in their own lazily-loaded chunks.
 */
import { Locale } from '@dimensiondev/enums';
import { type I18n, i18n as i18nCore, type Messages, setupI18n } from '@lingui/core';

export const supportedLocales: Record<Locale, string> = {
    [Locale.en]: 'English',
    [Locale.es]: 'Español',
    [Locale.ja]: '日本語',
    [Locale.ko]: '한국어',
    [Locale.zhHans]: '简体中文',
    [Locale.zhHant]: '繁體中文',
};

/**
 * Maps a BCP 47 language tag onto a supported catalog. Mirrors
 * apps/web/src/helpers/resolveLocale.ts so every Firefly surface agrees on which
 * Chinese tags are Simplified — notably zh-HK / zh-MO / zh-Hant-* are Traditional.
 */
export function resolveLanguageLocale(language: string | undefined): Locale {
    if (!language) return Locale.en;
    if (language.startsWith('en')) return Locale.en;
    if (language.startsWith('es')) return Locale.es;
    if (language.startsWith('ja')) return Locale.ja;
    if (language.startsWith('ko')) return Locale.ko;
    if (language.startsWith('zh'))
        return ['zh', 'zh-CN', 'zh-SG'].includes(language) || language.startsWith('zh-Hans')
            ? Locale.zhHans
            : Locale.zhHant;
    return Locale.en;
}

export function resolveLocale(locale: string | undefined): Locale {
    if (!locale) return Locale.en;
    return Object.values(Locale).includes(locale as Locale) ? (locale as Locale) : resolveLanguageLocale(locale);
}

/**
 * Builds the instance for one locale. `locales` is that locale alone: passing all six
 * would make Intl number/date/plural formatting always resolve the first entry ('en').
 */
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
