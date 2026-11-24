import { KeyType } from '@dimensiondev/enums';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { memoizeWithRedis } from '#/helpers/memoizeWithRedis.js';

const redis = vi.hoisted(() => ({
    hget: vi.fn(),
    hset: vi.fn(),
    hdel: vi.fn(),
    hexpire: vi.fn(),
}));

vi.mock('#/libs/Redis.js', () => ({
    redisReader: { hget: redis.hget },
    redisWriter: { hset: redis.hset, hdel: redis.hdel, hexpire: redis.hexpire },
}));
vi.mock('#/libs/Logger.js', () => ({ logger: { debug: vi.fn(), warn: vi.fn(), error: vi.fn() } }));

describe('memoizeWithRedis', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        redis.hset.mockResolvedValue(1);
        redis.hexpire.mockResolvedValue([1]);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('calls through without touching Redis in the browser', async () => {
        vi.stubGlobal('window', {});
        const fetcher = vi.fn(async (id: string) => `value-${id}`);
        const memoized = memoizeWithRedis(fetcher, { key: KeyType.PostState });

        await expect(memoized('1')).resolves.toBe('value-1');
        expect(fetcher).toHaveBeenCalledTimes(1);
        expect(redis.hget).not.toHaveBeenCalled();
        expect(redis.hset).not.toHaveBeenCalled();
    });

    it('serves a fresh cached value on the server', async () => {
        redis.hget.mockResolvedValue({ expiresAt: Date.now() + 60_000, ttl: 60_000, value: 'cached' });
        const fetcher = vi.fn(async (_id: string) => 'fresh');
        const memoized = memoizeWithRedis(fetcher, { key: KeyType.PostState });

        await expect(memoized('1')).resolves.toBe('cached');
        expect(fetcher).not.toHaveBeenCalled();
    });

    it('fetches and stores the value on a server cache miss', async () => {
        redis.hget.mockResolvedValue(null);
        const fetcher = vi.fn(async (_id: string) => 'fresh');
        const memoized = memoizeWithRedis(fetcher, { key: KeyType.PostState });

        await expect(memoized('1')).resolves.toBe('fresh');
        expect(fetcher).toHaveBeenCalledTimes(1);
        expect(redis.hset).toHaveBeenCalledTimes(1);
    });
});
