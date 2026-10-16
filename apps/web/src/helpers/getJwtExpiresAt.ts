import { parseJson } from '@dimensiondev/utils/parseJson';

/**
 * Read the standard `exp` claim of a JWT and return it as a ms epoch.
 * Returns `0` when the token is malformed or carries no `exp`, so callers treat expiry as unknown.
 */
export function getJwtExpiresAt(token: string): number {
    // JWT structure: <header>.<payload>.<signature>, each base64url-encoded.
    const base64url = token.split('.')[1];
    if (!base64url) return 0;

    try {
        const payload = parseJson<{ exp?: unknown }>(atob(base64url.replace(/-/g, '+').replace(/_/g, '/')));
        return payload && typeof payload.exp === 'number' ? payload.exp * 1000 : 0;
    } catch {
        return 0;
    }
}
