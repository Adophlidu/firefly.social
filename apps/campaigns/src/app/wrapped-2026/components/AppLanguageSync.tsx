'use client';

import { requestNativeBridge } from '@dimensiondev/campaign/bridge/requestNativeBridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';
import { readCookieValue } from '@dimensiondev/utils/readCookie';
import { useRouter } from 'next/navigation.js';
import { useEffect } from 'react';

import { resolveAppLocale, WRAPPED_APP_LOCALE_COOKIE } from '#/app/wrapped-2026/locale.js';

/** Follows the Firefly app's language. No on-page switcher — web/app cookies drive locale. */
export function AppLanguageSync() {
    const router = useRouter();

    useEffect(() => {
        if (!nativeBridgeProvider.supported) return;

        const syncLanguage = async () => {
            try {
                const language = await requestNativeBridge(SupportedMethod.GET_LANGUAGE, {});
                if (!language) return;
                const locale = resolveAppLocale(language);
                if (readCookieValue(document.cookie, WRAPPED_APP_LOCALE_COOKIE) === locale) return;
                document.cookie = `${WRAPPED_APP_LOCALE_COOKIE}=${locale};path=/;samesite=lax`;
                router.refresh();
            } catch (error) {
                console.error('[AppLanguageSync] Failed to read the app language:', error);
            }
        };

        void syncLanguage();
    }, [router]);

    return null;
}
