import type { StorageAdapter } from '#/types.js';

/**
 * Same-origin `localStorage` key where apps/web publishes the Firefly API it
 * talks to. Every sub-app (chat, dm, wallet) is served under apps/web's
 * origin, so reading it makes them call the same API as the page around them.
 */
export const FIREFLY_API_ROOT_STORAGE_KEY = 'firefly-api-root';

/** The only values honoured, so a stray write can never send a token elsewhere. */
const FIREFLY_API_ROOTS = new Set(['https://api.firefly.land', 'https://api-dev.firefly.land']);

function getDefaultStorage(): StorageAdapter | null {
    try {
        return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
        // Accessing localStorage can throw (e.g. sandboxed iframes, blocked cookies).
        return null;
    }
}

/** Called by apps/web on startup with the API root it was built against. */
export function publishFireflyApiRoot(url: string, storage = getDefaultStorage()): void {
    if (!FIREFLY_API_ROOTS.has(url)) return;

    try {
        if (storage?.getItem(FIREFLY_API_ROOT_STORAGE_KEY) !== url) storage?.setItem(FIREFLY_API_ROOT_STORAGE_KEY, url);
    } catch {
        // Storage full or blocked: sub-apps fall back to their own default.
    }
}

/**
 * The API root apps/web published on this origin, or `fallback` when there is
 * none (a sub-app opened before apps/web ever ran here, or no storage, as on
 * the server). Read it at request time rather than once at startup: an
 * embedded sub-app can start before apps/web's script has published.
 */
export function resolveFireflyApiRoot(fallback: string, storage = getDefaultStorage()): string {
    try {
        const published = storage?.getItem(FIREFLY_API_ROOT_STORAGE_KEY);
        return published && FIREFLY_API_ROOTS.has(published) ? published : fallback;
    } catch {
        return fallback;
    }
}
