import { getMultiInfiniteQueryPageableFetchOptions } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { parseJson } from '@dimensiondev/utils/parseJson';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

describe('useMultiInfiniteQueryPageable', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test('a source that times out is retried on the next page instead of being dropped forever', async () => {
        const slowQueryFn = vi.fn(() => new Promise<Pageable<unknown, PageIndicator>>(() => {}));

        const fetchOptions = getMultiInfiniteQueryPageableFetchOptions(
            ['test'],
            [
                {
                    key: 'fast',
                    async queryFn({ pageParam }) {
                        const indicator = pageParam ? createIndicator(undefined, pageParam) : undefined;
                        return createPageable(
                            ['fast-item'],
                            createIndicator(indicator),
                            createNextIndicator(indicator, 'fast-cursor'),
                        );
                    },
                },
                {
                    key: 'slow',
                    timeout: 50,
                    queryFn: slowQueryFn,
                },
            ],
        );

        const page1Promise = fetchOptions.queryFn({ pageParam: fetchOptions.initialPageParam });
        await vi.advanceTimersByTimeAsync(50);
        const page1 = await page1Promise;

        expect(page1.data).toEqual(['fast-item']);
        expect(slowQueryFn).toHaveBeenCalledTimes(1);

        // The timed-out source's key must survive into the next cursor. Omitting it would
        // read back as "this source has no more pages" and drop it for the rest of the session.
        const page1Params = parseJson<Record<string, unknown>>(page1.nextIndicator?.id);
        expect(page1Params).toHaveProperty('slow');

        const nextParam = fetchOptions.getNextPageParam(page1);
        expect(nextParam).toBeTruthy();

        const page2Promise = fetchOptions.queryFn({ pageParam: nextParam! });
        await vi.advanceTimersByTimeAsync(50);
        await page2Promise;

        // The slow source must be attempted again on the next page, not silently skipped.
        expect(slowQueryFn).toHaveBeenCalledTimes(2);
    });
});
