import { Source } from '@dimensiondev/enums';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { consumePendingFollow, savePendingFollow } from '#/helpers/pendingFollow.js';

function createStorage() {
    const map = new Map<string, string>();
    return {
        getItem: (key: string) => map.get(key) ?? null,
        setItem: (key: string, value: string) => void map.set(key, value),
        removeItem: (key: string) => void map.delete(key),
    };
}

describe('pending follow', () => {
    beforeEach(() => {
        vi.stubGlobal('window', { sessionStorage: createStorage() });
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('completes once for the same profile', () => {
        savePendingFollow(Source.Farcaster, '123', 1000);

        expect(consumePendingFollow(Source.Farcaster, '123', 2000)).toBe(true);
        expect(consumePendingFollow(Source.Farcaster, '123', 2000)).toBe(false);
    });

    it('keeps the pending follow for a different profile', () => {
        savePendingFollow(Source.Farcaster, '123', 1000);

        expect(consumePendingFollow(Source.Bsky, '123', 2000)).toBe(false);
        expect(consumePendingFollow(Source.Farcaster, '456', 2000)).toBe(false);
        expect(consumePendingFollow(Source.Farcaster, '123', 2000)).toBe(true);
    });

    it('drops a pending follow older than ten minutes', () => {
        savePendingFollow(Source.Lens, 'abc', 0);

        expect(consumePendingFollow(Source.Lens, 'abc', 10 * 60 * 1000 + 1)).toBe(false);
        expect(consumePendingFollow(Source.Lens, 'abc', 1)).toBe(false);
    });

    it('does nothing without storage', () => {
        vi.stubGlobal('window', undefined);

        savePendingFollow(Source.Farcaster, '123');
        expect(consumePendingFollow(Source.Farcaster, '123')).toBe(false);
    });
});
