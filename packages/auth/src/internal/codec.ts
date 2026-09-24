import { parseJson } from '@dimensiondev/utils/parseJson';

/**
 * Encoding helpers that mirror the Firefly app's session serialization so this
 * package can read and write the exact same on-disk format.
 *
 * - "ascii" payloads: `btoa(JSON.stringify(x))`
 */

export function encodeAscii(payload: unknown): string {
    return btoa(JSON.stringify(payload));
}

export function decodeAscii<T>(payload: string): T | null {
    try {
        return parseJson<T>(atob(payload)) ?? null;
    } catch {
        return null;
    }
}
