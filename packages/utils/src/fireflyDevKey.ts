import { readCookieValue } from '#/readCookie.js';

/**
 * Debug-mode access key for the Firefly test backend. When an app turns on its
 * `NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE` flag, every request to the protected test
 * backend carries the key the user typed in. The key lives in sessionStorage, mirrored
 * into a session cookie so the apps/web proxy can check it on page requests and
 * so a new tab of the same browser session picks it up.
 */
export const FIREFLY_DEV_KEY_HEADER = 'firefly_dev_key';
export const FIREFLY_DEV_KEY_COOKIE = 'firefly_dev_key';
export const FIREFLY_DEV_KEY_STORAGE_KEY = 'firefly_dev_key';

export const FIREFLY_API_ORIGINS = [
    'https://api.firefly.land',
    'https://api-dev.firefly.land',
    'https://stamp.firefly.land',
    'https://stamp-dev.firefly.land',
    'https://mask-network.firefly.land',
    'https://mask-network-dev.firefly.land',
];

export function isFireflyApiOrigin(url: URL) {
    return FIREFLY_API_ORIGINS.includes(url.origin);
}

/**
 * Origins that sit behind the dev-key check. Only these get the header: a custom header makes the
 * browser send a CORS preflight, and hosts that do not list it in Access-Control-Allow-Headers
 * (mask-network-dev today) then fail every request. Add a host here once it checks the key.
 */
const FIREFLY_DEV_KEY_ORIGINS = ['https://api-dev.firefly.land'];

export function isFireflyDevKeyOrigin(url: URL) {
    return FIREFLY_DEV_KEY_ORIGINS.includes(url.origin);
}

// Without a Max-Age the cookie lives for the browser session, like sessionStorage.
function writeCookie(value: string, maxAge?: number) {
    if (typeof document === 'undefined') return;
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    const expires = maxAge === undefined ? '' : `; Max-Age=${maxAge}`;
    document.cookie = `${FIREFLY_DEV_KEY_COOKIE}=${encodeURIComponent(value)}; Path=/; SameSite=Lax${secure}${expires}`;
}

/** Reads the key from sessionStorage, falling back to the cookie (a new tab) and restoring it. */
export function readFireflyDevKey() {
    try {
        const stored = sessionStorage.getItem(FIREFLY_DEV_KEY_STORAGE_KEY);
        if (stored) return stored;
    } catch {
        // Storage can be blocked; the cookie still works.
    }

    const fromCookie = typeof document === 'undefined' ? '' : readCookieValue(document.cookie, FIREFLY_DEV_KEY_COOKIE);
    if (fromCookie) {
        try {
            sessionStorage.setItem(FIREFLY_DEV_KEY_STORAGE_KEY, fromCookie);
        } catch {
            // ignore
        }
    }
    return fromCookie;
}

export function saveFireflyDevKey(key: string) {
    try {
        sessionStorage.setItem(FIREFLY_DEV_KEY_STORAGE_KEY, key);
    } catch {
        // ignore
    }

    writeCookie(key);
}

export function clearFireflyDevKey() {
    try {
        sessionStorage.removeItem(FIREFLY_DEV_KEY_STORAGE_KEY);
    } catch {
        // ignore
    }

    writeCookie('', 0);
}

function resolveUrl(input: RequestInfo | URL) {
    const raw = input instanceof URL ? input.href : input instanceof Request ? input.url : input;
    try {
        return new URL(raw, typeof location === 'undefined' ? undefined : location.href);
    } catch {
        return null;
    }
}

/**
 * Wraps `globalThis.fetch` so requests to a dev-key origin carry the key.
 * Covers code that calls `fetch` directly (shared packages, perps, raw calls)
 * instead of an app's own fetch helper. Browser only; safe to call twice.
 */
export function installFireflyDevKeyFetch() {
    if (typeof window === 'undefined') return;

    const marker = '__fireflyDevKeyFetch';
    const target = globalThis as typeof globalThis & { [marker]?: boolean };
    if (target[marker]) return;
    target[marker] = true;

    const originalFetch = globalThis.fetch;
    globalThis.fetch = (input, init) => {
        const url = resolveUrl(input);
        const key = url && isFireflyDevKeyOrigin(url) ? readFireflyDevKey() : '';
        if (!key) return originalFetch(input, init);

        // `init.headers` replaces the headers of a Request input, so start from whichever wins.
        const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
        if (!headers.has(FIREFLY_DEV_KEY_HEADER)) headers.set(FIREFLY_DEV_KEY_HEADER, key);
        return originalFetch(input, { ...init, headers });
    };
}
