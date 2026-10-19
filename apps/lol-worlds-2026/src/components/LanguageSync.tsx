'use client';

import { useEffect } from 'react';

import { getLocaleAsync, getLocaleFromCookie } from '#/helpers/getLocale.js';
import { defaultLocale, toActivityLocale } from '#/i18n/locale.js';

export function LanguageSync() {
    useEffect(() => {
        if (typeof document === 'undefined') return;

        const syncLanguage = async () => {
            try {
                const rawCurrent = getLocaleFromCookie();
                const rawNext = await getLocaleAsync();
                const activityCurrent = toActivityLocale(rawCurrent ?? defaultLocale);
                const activityNext = toActivityLocale(rawNext);

                if (activityCurrent !== activityNext) {
                    const expires = new Date();
                    expires.setFullYear(expires.getFullYear() + 1);
                    document.cookie = `locale=${rawNext}; path=/; expires=${expires.toUTCString()}`;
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
