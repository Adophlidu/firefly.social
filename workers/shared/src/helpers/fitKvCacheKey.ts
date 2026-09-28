/** Cloudflare KV rejects keys longer than 512 bytes. */
const KV_KEY_MAX_BYTES = 512;

/**
 * Lucky Drop / `PostData_v2` links encode the payload in the query string and
 * blow past the KV key limit. Hash only those keys so shorter URLs keep their
 * existing cache entries.
 */
export async function fitKvCacheKey(key: string) {
    const bytes = new TextEncoder().encode(key);
    if (bytes.byteLength <= KV_KEY_MAX_BYTES) return key;

    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    return `kv:${hex}`;
}
