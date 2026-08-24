'use client';

import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import {
    PREFERS_DARK_QUERY,
    readPersistedThemeMode,
    readRootClassFromCookie,
    resolveIsDarkMode,
} from '@dimensiondev/utils/resolveIsDarkMode';
import { useSyncExternalStore } from 'react';

function subscribeHostTheme(onStoreChange: () => void) {
    window.addEventListener('storage', onStoreChange);
    return () => window.removeEventListener('storage', onStoreChange);
}

/**
 * Same resolution as apps/wallet's useIsDarkMode: host localStorage
 * (`global-theme-state`) first, then the `firefly_root_class` cookie apps/web
 * writes, then the OS. Cookie is the host-theme fallback when this iframe has
 * no persist payload of its own.
 */
export function useIsDarkMode() {
    const themeMode = useSyncExternalStore(
        subscribeHostTheme,
        () => readPersistedThemeMode(),
        () => undefined,
    );
    const rootClass = typeof document === 'undefined' ? '' : readRootClassFromCookie(document.cookie);
    const isDarkOS = useMediaQuery(PREFERS_DARK_QUERY);
    return resolveIsDarkMode(themeMode, rootClass, isDarkOS);
}
