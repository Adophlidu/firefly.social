import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { requestNativeBridge } from '#/bridge/requestNativeBridge.js';
import { defaultLocale, isValidLocale, type Locale, LOCALE_COOKIE, resolveLanguageLocale } from '#/i18n/locale.js';

let pendingLocalePromise: Promise<Locale> | null = null;

export function getLocaleFromCookie(): Locale | null {
    if (typeof document === 'undefined') return null;

    const cookie = document.cookie.split('; ').find((row) => row.startsWith(`${LOCALE_COOKIE}=`));
    const value = cookie?.split('=')[1];
    return isValidLocale(value) ? value : null;
}

/** The native app's language inside the Firefly app WebView, otherwise the cookie locale. */
export async function getLocaleAsync(): Promise<Locale> {
    if (pendingLocalePromise) {
        return pendingLocalePromise;
    }

    pendingLocalePromise = (async () => {
        if (nativeBridgeProvider.supported) {
            try {
                const language = await requestNativeBridge(SupportedMethod.GET_LANGUAGE, {});
                if (language) return resolveLanguageLocale(language);
            } catch {
                // Silently fall back to the cookie
            }
        }

        return getLocaleFromCookie() ?? defaultLocale;
    })();

    try {
        return await pendingLocalePromise;
    } finally {
        pendingLocalePromise = null;
    }
}
