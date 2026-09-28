import { describe, expect, it } from 'vitest';

import { fitKvCacheKey } from '#/helpers/fitKvCacheKey.js';

describe('fitKvCacheKey', () => {
    it('keeps short keys unchanged', async () => {
        const key = 'og:https://firefly.social/post/123';
        expect(await fitKvCacheKey(key)).toBe(key);
    });

    it('keeps keys at exactly 512 bytes unchanged', async () => {
        const key = 'a'.repeat(512);
        expect(await fitKvCacheKey(key)).toBe(key);
    });

    it('hashes keys past 512 bytes into a SHA-256 hex key', async () => {
        const key = 'a'.repeat(513);
        expect(await fitKvCacheKey(key)).toMatch(/^kv:[0-9a-f]{64}$/);
    });

    it('matches the SHA-256 digest of the key', async () => {
        const key = `og:https://example.com/?data=${'x'.repeat(600)}`;
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
        const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');

        expect(await fitKvCacheKey(key)).toBe(`kv:${hex}`);
    });

    it('is deterministic and distinguishes different long keys', async () => {
        const a = `og:https://example.com/?data=${'a'.repeat(600)}`;
        const b = `og:https://example.com/?data=${'b'.repeat(600)}`;

        expect(await fitKvCacheKey(a)).toBe(await fitKvCacheKey(a));
        expect(await fitKvCacheKey(a)).not.toBe(await fitKvCacheKey(b));
    });

    it('measures the limit in UTF-8 bytes, not characters', async () => {
        // 171 CJK characters are 513 bytes in UTF-8
        const key = '中'.repeat(171);

        expect(key.length).toBeLessThan(512);
        expect(await fitKvCacheKey(key)).toMatch(/^kv:[0-9a-f]{64}$/);
    });
});
