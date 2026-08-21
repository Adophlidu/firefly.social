'use client';

import { Locale, SiteCookies } from '@dimensiondev/enums';
import type { I18n, Messages } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { type PropsWithChildren, use } from 'react';

import { activateI18n, createI18nInstance, resolveLocale } from '#/i18n/core.js';

type LinguiClientProviderProps = PropsWithChildren<{ locale: string }>;

// Static specifiers keep each catalog in its own lazily-loaded chunk, so the
// client bundle ships only the active locale instead of all six.
const catalogLoaders: Record<Locale, () => Promise<{ messages: Messages }>> = {
    [Locale.en]: () => import('#/locales/en/messages.js'),
    [Locale.es]: () => import('#/locales/es/messages.js'),
    [Locale.ja]: () => import('#/locales/ja/messages.js'),
    [Locale.ko]: () => import('#/locales/ko/messages.js'),
    [Locale.zhHans]: () => import('#/locales/zh-Hans/messages.js'),
    [Locale.zhHant]: () => import('#/locales/zh-Hant/messages.js'),
};

const i18nInstances = new Map<Locale, Promise<I18n>>();

function loadI18nInstance(locale: Locale): Promise<I18n> {
    const cached = i18nInstances.get(locale);
    if (cached) return cached;
    const instance = catalogLoaders[locale]().then((catalog) => createI18nInstance(locale, catalog.messages));
    i18nInstances.set(locale, instance);
    return instance;
}

function getLocaleFromClientCookie(): Locale | null {
    const pair = document.cookie.split('; ').find((x) => x.startsWith(`${SiteCookies.Locale}=`));
    if (!pair) return null;
    const value = pair.split('=')[1];
    return Object.values(Locale).includes(value as Locale) ? (value as Locale) : null;
}

/**
 * Same-origin cookie precedent as the theme script in layout.tsx: the `locale`
 * cookie apps/web writes (SiteCookies.Locale) is directly readable here through
 * the `/chat-iframe` reverse proxy. `locale` (the server-resolved prop, from
 * layout.tsx's own cookie read) covers the first paint / non-embedded case; a
 * client-only cookie override is not needed beyond that since this app has no
 * in-page language switcher of its own.
 */
export function LinguiClientProvider({ locale, children }: LinguiClientProviderProps) {
    const resolved =
        typeof document === 'undefined'
            ? resolveLocale(locale)
            : (getLocaleFromClientCookie() ?? resolveLocale(locale));
    const i18n = use(loadI18nInstance(resolved));
    activateI18n(resolved, i18n);

    return <I18nProvider i18n={i18n}>{children}</I18nProvider>;
}
