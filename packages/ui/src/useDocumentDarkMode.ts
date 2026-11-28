'use client';

import { useSyncExternalStore } from 'react';

// Inlined rather than imported from @dimensiondev/utils/resolveIsDarkMode: that
// module reads an enum at module scope, which crashes in apps/web unit tests
// that partially mock @dimensiondev/enums and transitively load this hook.
const PREFERS_DARK_QUERY = '(prefers-color-scheme: dark)';

function getSnapshot() {
    if (typeof document !== 'undefined') {
        const { classList } = document.documentElement;
        if (classList.contains('dark')) return true;
        if (classList.contains('light')) return false;
    }
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        return window.matchMedia(PREFERS_DARK_QUERY).matches;
    }
    return false;
}

function getServerSnapshot() {
    return false;
}

function subscribe(callback: () => void) {
    if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};

    const observer = typeof MutationObserver !== 'undefined' ? new MutationObserver(callback) : null;
    observer?.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
    });

    const mediaQuery = typeof window.matchMedia === 'function' ? window.matchMedia(PREFERS_DARK_QUERY) : null;
    mediaQuery?.addEventListener('change', callback);

    return () => {
        observer?.disconnect();
        mediaQuery?.removeEventListener('change', callback);
    };
}

/**
 * Tracks the active dark-mode state from `<html class="dark|light">`, falling
 * back to `prefers-color-scheme: dark` when no root class has been set yet.
 */
export function useDocumentDarkMode() {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
