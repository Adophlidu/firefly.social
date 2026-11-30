/**
 * A short, non-reversible stand-in for a credential, for use in React Query keys.
 * Query keys end up in error reports, breadcrumbs, devtools and persisted caches,
 * so a raw access token must never be part of one. The fingerprint still changes
 * whenever the token does (account switch, refresh). `null` / `undefined` pass
 * through so "signed out" and "not resolved yet" stay distinguishable.
 */
export function fingerprintToken<T extends string | null | undefined>(token: T): T extends string ? string : T {
    if (typeof token !== 'string') return token as T extends string ? string : T;

    // FNV-1a, 32-bit: lossy by design, a JWT cannot be recovered from it.
    let hash = 0x811c9dc5;
    for (let i = 0; i < token.length; i += 1) {
        hash ^= token.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return `fp:${(hash >>> 0).toString(16).padStart(8, '0')}` as T extends string ? string : T;
}
