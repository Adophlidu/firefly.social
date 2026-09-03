import {
    applyDocumentThemeClass,
    PREFERS_DARK_QUERY,
    readThemeSources,
    resolveIsDarkMode,
    THEME_STORAGE_KEY,
} from '@dimensiondev/utils/resolveIsDarkMode';

/**
 * Resolves the host theme from the same sources apps/web writes, in the same order:
 * the persisted `themeMode` in localStorage, then the `firefly_root_class` cookie,
 * then the OS preference. This iframe is same-origin with the host, so both are readable.
 */
export function resolveHostIsDarkMode(): boolean {
    const { themeMode, rootClass, isDarkOS } = readThemeSources();
    return resolveIsDarkMode(themeMode, rootClass, isDarkOS);
}

/** Puts the resolved `dark`/`light` class on `<html>`, replacing the other one. */
export function applyHostTheme(): void {
    applyDocumentThemeClass(resolveHostIsDarkMode());
}

/**
 * Keeps `<html>` on the host's theme class for the life of the app. The inline script in
 * index.html covers the first paint; this covers every change after it:
 *
 * - `storage` fires in this document when the host page (another same-origin document)
 *   writes a new `themeMode`, which is how a theme switch in apps/web reaches the iframe.
 * - the `prefers-color-scheme` listener covers an OS switch. Re-resolving from scratch is
 *   enough: an explicit `light`/`dark` themeMode wins over the OS in `resolveIsDarkMode`,
 *   so the media change only has an effect while the mode is `default` (or unset).
 *
 * Returns the unsubscribe callback.
 */
export function startThemeSync(): () => void {
    applyHostTheme();

    const handleStorage = (event: StorageEvent) => {
        // A null key means the host called `localStorage.clear()`, which drops the theme too.
        if (event.key !== null && event.key !== THEME_STORAGE_KEY) return;
        applyHostTheme();
    };
    window.addEventListener('storage', handleStorage);

    const media = window.matchMedia(PREFERS_DARK_QUERY);
    const handleMediaChange = () => applyHostTheme();
    media.addEventListener('change', handleMediaChange);

    return () => {
        window.removeEventListener('storage', handleStorage);
        media.removeEventListener('change', handleMediaChange);
    };
}
