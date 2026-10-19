import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { requestNativeBridge } from '#/helpers/requestNativeBridge.js';
import { defaultLocale, isValidLocale, type Locale, resolveLanguageLocale } from '#/i18n/locale.js';

export type { Locale } from '#/i18n/locale.js';

let pendingLocalePromise: Promise<Locale> | null = null;

export function getLocale(): Locale {
    return getLocaleFromCookie() ?? defaultLocale;
}

export function getLocaleFromCookie(): Locale | null {
    if (typeof document !== 'undefined') {
        const cookie = document.cookie.split('; ').find((row) => row.startsWith('locale='));
        if (cookie) {
            const value = cookie.split('=')[1];
            if (isValidLocale(value)) {
                return value;
            }
        }
    }
    return null;
}

export async function getLocaleAsync(): Promise<Locale> {
    if (pendingLocalePromise) {
        return pendingLocalePromise;
    }

    pendingLocalePromise = (async () => {
        if (nativeBridgeProvider.supported) {
            try {
                const language = await requestNativeBridge(SupportedMethod.GET_LANGUAGE, {});

                if (language) {
                    return resolveLanguageLocale(language);
                }
            } catch {
                // Silently fall back to cookie
            }
        }

        return getLocale();
    })();

    try {
        return await pendingLocalePromise;
    } finally {
        pendingLocalePromise = null;
    }
}
