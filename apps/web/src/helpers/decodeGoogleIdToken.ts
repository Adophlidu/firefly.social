import { parseJson } from '@dimensiondev/utils/parseJson';

export interface GoogleIdTokenClaims {
    /** The Google account id; next-auth uses the same value as the session's user id. */
    sub: string;
    /** Seconds since epoch. */
    iat: number;
    /** Seconds since epoch. */
    exp: number;
    email?: string;
    picture?: string;
}

/**
 * Reads the claims of the ID token Google One Tap hands back. The signature is not
 * checked here: the Firefly API verifies the token when it is exchanged for a session.
 * Returns null when the token is malformed or misses `sub`, `iat` or `exp`.
 */
export function decodeGoogleIdToken(token: string): GoogleIdTokenClaims | null {
    // JWT structure: <header>.<payload>.<signature>, each base64url-encoded.
    const encoded = token.split('.')[1];
    if (!encoded) return null;

    try {
        const base64 = encoded
            .replaceAll('-', '+')
            .replaceAll('_', '/')
            .padEnd(Math.ceil(encoded.length / 4) * 4, '=');
        // The payload is UTF-8 (names and emails may be non-ASCII); atob alone yields Latin-1.
        const json = new TextDecoder().decode(Uint8Array.from(atob(base64), (character) => character.charCodeAt(0)));
        const claims = parseJson<Record<string, unknown>>(json);
        if (!claims) return null;

        const { sub, iat, exp, email, picture } = claims;
        if (typeof sub !== 'string' || !sub || typeof iat !== 'number' || typeof exp !== 'number') return null;

        return {
            sub,
            iat,
            exp,
            email: typeof email === 'string' ? email : undefined,
            picture: typeof picture === 'string' ? picture : undefined,
        };
    } catch {
        return null;
    }
}
