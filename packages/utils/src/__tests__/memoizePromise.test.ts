import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { memoizePromise, memoizePromiseWithTime } from '../memoizePromise';

describe('memoizePromise', () => {
    test('caches successful results by resolver key', async () => {
        const f = vi.fn(async (id: string) => `result-${id}`);
        const memoized = memoizePromise(f, (id) => id);

        await expect(memoized('a')).resolves.toBe('result-a');
        await expect(memoized('a')).resolves.toBe('result-a');
        await expect(memoized('b')).resolves.toBe('result-b');

        expect(f).toHaveBeenCalledTimes(2);
    });

    test('evicts the cache entry on rejection so a retry re-invokes f', async () => {
        const f = vi.fn(async (id: string) => {
            if (f.mock.calls.length === 1) throw new Error('boom');
            return `result-${id}`;
        });
        const memoized = memoizePromise(f, (id) => id);

        await expect(memoized('a')).rejects.toThrow('boom');
        await expect(memoized('a')).resolves.toBe('result-a');

        expect(f).toHaveBeenCalledTimes(2);
    });
});

describe('memoizePromiseWithTime', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test('caches results within cacheTime', async () => {
        const f = vi.fn(async (id: string) => `result-${id}`);
        const memoized = memoizePromiseWithTime(f, (id) => id, { cacheTime: 10 });

        await expect(memoized('a')).resolves.toBe('result-a');
        await expect(memoized('a')).resolves.toBe('result-a');

        expect(f).toHaveBeenCalledTimes(1);
    });

    test('re-invokes f after the cache entry expires', async () => {
        const f = vi.fn(async (id: string) => `result-${id}`);
        const memoized = memoizePromiseWithTime(f, (id) => id, { cacheTime: 10 });

        await expect(memoized('a')).resolves.toBe('result-a');

        vi.setSystemTime(Date.now() + 11 * 1000);

        await expect(memoized('a')).resolves.toBe('result-a');

        expect(f).toHaveBeenCalledTimes(2);
    });

    test('clear() resets both the in-flight task cache and the result cache', async () => {
        const f = vi.fn(async (id: string) => `result-${id}`);
        const memoized = memoizePromiseWithTime(f, (id) => id, { cacheTime: 10 });

        await expect(memoized('a')).resolves.toBe('result-a');
        memoized.clear();
        await expect(memoized('a')).resolves.toBe('result-a');

        expect(f).toHaveBeenCalledTimes(2);
    });
});
