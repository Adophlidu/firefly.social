import { Locale } from '@dimensiondev/enums';
import { activateI18n } from '@dimensiondev/i18n/activateI18n';
import { createCatalogLoader } from '@dimensiondev/i18n/createCatalogLoader';
import { normalizeLocale, readLocaleFromCookie } from '@dimensiondev/utils/readCookie';
import { resolveLanguageLocale } from '@dimensiondev/utils/resolveLanguageLocale';
import type { I18n } from '@lingui/core';

// Static specifiers keep each catalog in its own lazily-loaded chunk, so the
// bundle ships only the active locale instead of all six.
const loadI18nInstance = createCatalogLoader({
    [Locale.en]: () => import('#/locales/en/messages.js'),
    [Locale.es]: () => import('#/locales/es/messages.js'),
    [Locale.ja]: () => import('#/locales/ja/messages.js'),
    [Locale.ko]: () => import('#/locales/ko/messages.js'),
    [Locale.zhHans]: () => import('#/locales/zh-Hans/messages.js'),
    [Locale.zhHant]: () => import('#/locales/zh-Hant/messages.js'),
});

/**
 * Same-origin cookie precedent as apps/chat: the `locale` cookie apps/web writes
 * (SiteCookies.Locale) is readable here through the `/dm-iframe` reverse proxy.
 * The browser's own language is only the fallback for the non-embedded case.
 */
export function resolveActiveLocale(): Locale {
    const fromCookie = typeof document === 'undefined' ? undefined : readLocaleFromCookie(document.cookie);
    return normalizeLocale(fromCookie) ?? resolveLanguageLocale(navigator.language);
}

/** Loads the active locale's catalog and returns the activated i18n instance. */
export async function loadActiveI18n(): Promise<I18n> {
    const locale = resolveActiveLocale();
    return activateI18n(locale, await loadI18nInstance(locale));
}
