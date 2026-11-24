import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { squashCallback } from '../squashCallback';

describe('squashCallback', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test('shares one call per key within the expiration window', async () => {
        const f = vi.fn(async (id: string) => `result-${id}`);
        const squashed = squashCallback(f as (...args: unknown[]) => Promise<string>, {
            resolver: (id) => `share-${id}`,
        });

        await Promise.all([squashed('a'), squashed('a')]);
        await squashed('b');

        expect(f).toHaveBeenCalledTimes(2);
    });

    test('calls again after the entry expires', async () => {
        const f = vi.fn(async () => 'ok');
        const squashed = squashCallback(f, { expiration: 100, resolver: () => 'expire' });

        await squashed();
        vi.advanceTimersByTime(100);
        await squashed();

        expect(f).toHaveBeenCalledTimes(2);
    });

    test('calls again after a rejection', async () => {
        const f = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce('ok');
        const squashed = squashCallback(f, { expiration: 10_000, resolver: () => 'reject' });

        await expect(squashed()).rejects.toThrow('boom');
        await expect(squashed()).resolves.toBe('ok');

        expect(f).toHaveBeenCalledTimes(2);
    });
});
