/**
 * Encode a Uint8Array to a URL-safe base64 string (no padding).
 * Compatible with Cloudflare Workers runtime.
 */
export function bytesToBase64url(bytes: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Encode a UTF-8 string to its byte representation.
 */
export function stringToBytes(str: string): Uint8Array {
    return new TextEncoder().encode(str);
}
