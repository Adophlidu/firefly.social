/**
 * A short, non-reversible stand-in for a credential, for use in React Query keys.
 * Query keys end up in error reports, breadcrumbs, devtools and persisted caches,
 * so a raw access token must never be part of one. The fingerprint still changes
 * whenever the token does (account switch, refresh). `null` / `undefined` pass
 * through so "signed out" and "not resolved yet" stay distinguishable.
 */
export function fingerprintToken<T extends string | null | undefined>(token: T): T extends string ? string : T {
    if (typeof token !== 'string') return token as T extends string ? string : T;

    // 32-bit polynomial hash: lossy by design, a JWT cannot be recovered from it.
    // Uses modular arithmetic instead of bit ops to satisfy the no-bitwise lint rule.
    let hash = 0x811c9dc5;
    for (let i = 0; i < token.length; i += 1) {
        hash = Math.imul(hash + token.charCodeAt(i), 0x01000193);
    }

    const unsigned = hash < 0 ? hash + 0x100000000 : hash;
    return `fp:${unsigned.toString(16).padStart(8, '0')}` as T extends string ? string : T;
}
