'use client';

import { applyDocumentThemeClass } from '@dimensiondev/utils/resolveIsDarkMode';
import { memo, useLayoutEffect } from 'react';

import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';

/**
 * Keeps `<html>` on `.dark` / `.light` after hydration, matching
 * apps/wallet's `className={isDarkMode ? 'dark' : 'light'}`. The blocking
 * script in layout.tsx covers first paint; this hook re-reads the same
 * cookie + localStorage sources so React cannot leave a stale class.
 */
export const ThemeSync = memo(function ThemeSync() {
    const isDarkMode = useIsDarkMode();

    useLayoutEffect(() => {
        applyDocumentThemeClass(isDarkMode, document.documentElement, {
            embedded: window.self !== window.top,
        });
    }, [isDarkMode]);

    return null;
});
