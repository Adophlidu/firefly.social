/**
 * Client-safe i18n primitives — deliberately catalog-free.
 * Do NOT statically import compiled catalogs (`#/locales/...`) here: this module
 * is part of every client bundle via LinguiClientProvider, and importing catalogs
 * would ship all locales to every visitor. Server code that needs every catalog
 * statically should import '#/i18n/server.js' instead.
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
