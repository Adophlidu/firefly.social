'use client';

import { Locale } from '@dimensiondev/enums';
import { readCookieValue } from '@dimensiondev/utils/readCookie';
import type { I18n, Messages } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { createContext, type PropsWithChildren, use, useCallback, useEffect, useState } from 'react';

import { activateI18n, createI18nInstance, matchSupportedLocale, resolveLocale } from '#/i18n/core.js';

// This app is a standalone microsite with no [locale] route and no apps/web reverse
// proxy to relay a shared locale cookie (unlike apps/chat/dm) — the language switcher
// below is the only source of a locale override, persisted here for the next visit.
const LOCALE_COOKIE_NAME = 'hotpot-locale';
const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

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

function getStoredLocale(): Locale | null {
    if (typeof document === 'undefined') return null;
    const raw = readCookieValue(document.cookie, LOCALE_COOKIE_NAME);
    return raw ? resolveLocale(raw) : null;
}

function persistLocale(locale: Locale) {
    document.cookie = `${LOCALE_COOKIE_NAME}=${locale};path=/;max-age=${LOCALE_COOKIE_MAX_AGE};samesite=lax`;
}

interface LocaleContextValue {
    locale: Locale;
    setLocale: (locale: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function useLocale(): LocaleContextValue {
    const context = use(LocaleContext);
    if (!context) throw new Error('useLocale must be used within LinguiClientProvider');
    return context;
}

type LinguiClientProviderProps = PropsWithChildren<{ locale: string }>;

/**
 * `locale` is the static build-time default (always "en" — see layout.tsx for why metadata
 * and the initial HTML aren't per-request locale-resolved). The first render always matches
 * that default so server and client hydration agree; a stored cookie or the browser's
 * language is applied right after mount instead of during the initial render, trading a
 * one-time post-hydration catalog swap for keeping this route statically generated.
 */
export function LinguiClientProvider({ locale, children }: LinguiClientProviderProps) {
    const [overrideLocale, setOverrideLocale] = useState<Locale | null>(null);
    const resolved = overrideLocale ?? resolveLocale(locale);
    const i18n = use(loadI18nInstance(resolved));
    activateI18n(resolved, i18n);

    const setLocale = useCallback((next: Locale) => {
        persistLocale(next);
        setOverrideLocale(next);
    }, []);

    useEffect(() => {
        const stored = getStoredLocale();
        const detected = stored ?? matchSupportedLocale(navigator.languages ?? [navigator.language]);
        if (detected && detected !== resolved) setOverrideLocale(detected);
        // Only run once, right after mount — `resolved` intentionally excluded to avoid re-running on every switch.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <I18nProvider i18n={i18n}>
            <LocaleContext value={{ locale: resolved, setLocale }}>{children}</LocaleContext>
        </I18nProvider>
    );
}
