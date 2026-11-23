'use client';

import { useEffect } from 'react';

import { getLocaleAsync, getLocaleFromCookie } from '#/i18n/getLocale.js';
import { defaultLocale, LOCALE_COOKIE } from '#/i18n/locale.js';

/** Follows the native app's language: rewrites the locale cookie and reloads when it differs. */
export function LanguageSync() {
    useEffect(() => {
        if (typeof document === 'undefined') return;

        const syncLanguage = async () => {
            try {
                const current = getLocaleFromCookie() ?? defaultLocale;
                const next = await getLocaleAsync();

                if (current !== next) {
                    const expires = new Date();
                    expires.setFullYear(expires.getFullYear() + 1);
                    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; expires=${expires.toUTCString()}`;
                    window.location.reload();
                }
            } catch (error) {
                console.error('[LanguageSync] Failed to sync language:', error);
            }
        };

        syncLanguage();
    }, []);

    return null;
}
