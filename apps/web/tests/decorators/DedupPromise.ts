import { describe, expect, it, vi } from 'vitest';

import { DedupPromise } from '#/decorators/DedupPromise.js';

// Without this mock, bom.window is undefined on the server and the decorator
// becomes a no-op (returns the original descriptor), so none of the behaviour
// below would be exercised.
vi.mock('@dimensiondev/utils/bom', () => ({
    bom: { window: {} },
}));

interface Deferred<T> {
    promise: Promise<T>;
    resolve: (value: T) => void;
    reject: (error: unknown) => void;
}

function createDeferred<T>(): Deferred<T> {
    const deferred = {} as Deferred<T>;
    deferred.promise = new Promise<T>((resolve, reject) => {
        deferred.resolve = resolve;
        deferred.reject = reject;
    });
    return deferred;
}

describe('DedupPromise', () => {
    it('should dedupe concurrent in-flight calls for identical args', async () => {
        class TestService {
            callCount = 0;
            deferred: Deferred<string> | null = null;

            @DedupPromise((id: number) => `key:${id}`)
            fetchData(_id: number): Promise<string> {
                this.callCount += 1;
                const deferred = createDeferred<string>();
                this.deferred = deferred;
                return deferred.promise;
            }
        }

        const service = new TestService();

        // Two concurrent calls with the same key must share one in-flight request.
        const a = service.fetchData(1);
        const b = service.fetchData(1);

        expect(service.callCount).toBe(1);

        service.deferred!.resolve('data-1');

        expect(await a).toBe('data-1');
        expect(await b).toBe('data-1');
    });

    it('should evict on settle so a later call re-fetches', async () => {
        let callCount = 0;
        let resolveCurrent: (value: string) => void = () => {};

        class TestService {
            @DedupPromise((id: number) => `key:${id}`)
            fetchData(_id: number): Promise<string> {
                callCount += 1;
                return new Promise<string>((resolve) => {
                    resolveCurrent = resolve;
                });
            }
        }

        const service = new TestService();

        const first = service.fetchData(1);
        resolveCurrent('data-1');
        expect(await first).toBe('data-1');

        // A later call (after settle) must re-fetch rather than hit the cache.
        const second = service.fetchData(1);
        resolveCurrent('data-1');
        expect(await second).toBe('data-1');

        expect(callCount).toBe(2);
    });

    it('should not emit an unhandled rejection when the underlying call rejects', async () => {
        // Regression: the fire-and-forget cleanup promise must not re-reject.
        // Previously `result.finally(...)` discarded a promise that re-rejected
        // with the original error, surfacing as a top-level unhandledRejection.
        const rejections: unknown[] = [];
        const handler = (reason: unknown) => {
            rejections.push(reason);
        };
        process.on('unhandledRejection', handler);

        try {
            class TestService {
                @DedupPromise((id: number) => `key:${id}`)
                async fetchData(_id: number): Promise<string> {
                    throw new Error('Failed to fetch');
                }
            }

            const service = new TestService();

            await expect(service.fetchData(1)).rejects.toThrow('Failed to fetch');

            // Flush microtasks + a macrotask so Node's rejection detection runs
            // for any escaping floating promise before we assert.
            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(rejections).toEqual([]);
        } finally {
            process.off('unhandledRejection', handler);
        }
    });
});
