import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { createIndicator, createPageable, INITIAL_PAGEABLE_PARAM } from '@dimensiondev/utils/pageable';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { useSuspenseInfiniteQuery } = vi.hoisted(() => ({
    useSuspenseInfiniteQuery: vi.fn((_options?: unknown) => ({ data: [] })),
}));

vi.mock('@tanstack/react-query', () => ({ useSuspenseInfiniteQuery }));

import {
    AllPageableQueriesFailedError,
    getMultiInfiniteQueryPageableFetchOptions,
    useMultiInfiniteQueryPageable,
} from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';

type StringPage = Pageable<string, PageIndicator>;

function createStringPage(value: string, indicator = createIndicator()): StringPage {
    return createPageable([value], indicator);
}

describe('getMultiInfiniteQueryPageableFetchOptions', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    test('keeps fast providers when another provider ignores its deadline signal', async () => {
        vi.useFakeTimers();
        let hangingSignal: AbortSignal | undefined;
        const options = getMultiInfiniteQueryPageableFetchOptions<string, StringPage>(
            ['feed'],
            [
                {
                    key: 'fast',
                    queryFn: ({ indicator }) => Promise.resolve(createStringPage('fast', indicator)),
                },
                {
                    key: 'hanging',
                    timeout: 20,
                    queryFn: ({ signal }) => {
                        hangingSignal = signal;
                        return new Promise(() => undefined);
                    },
                },
            ],
        );

        const pending = options.queryFn({ pageParam: options.initialPageParam });
        await vi.advanceTimersByTimeAsync(20);
        const result = await pending;

        expect(result.data).toEqual(['fast']);
        expect(hangingSignal?.aborted).toBe(true);
    });

    test('rejects the aggregate query when its parent signal is aborted', async () => {
        const controller = new AbortController();
        const options = getMultiInfiniteQueryPageableFetchOptions<string, StringPage>(
            ['feed'],
            [
                {
                    key: 'hanging',
                    queryFn: () => new Promise(() => undefined),
                },
            ],
        );

        const result = options.queryFn({ pageParam: options.initialPageParam, signal: controller.signal });
        controller.abort();

        await expect(result).rejects.toMatchObject({ name: 'AbortError' });
    });

    test('passes the complete page indicator to each provider', async () => {
        const indicator = createIndicator(undefined, INITIAL_PAGEABLE_PARAM, 10);
        let receivedIndicator: PageIndicator | undefined;
        const options = getMultiInfiniteQueryPageableFetchOptions<string, StringPage>(
            ['feed'],
            [
                {
                    key: 'sized',
                    initialPageParam: indicator,
                    queryFn: ({ indicator }) => {
                        receivedIndicator = indicator;
                        return Promise.resolve(createStringPage('sized', indicator));
                    },
                },
            ],
        );

        await options.queryFn({ pageParam: options.initialPageParam });

        expect(receivedIndicator).toEqual(createIndicator(undefined, '', 10));
    });

    test('can reject when every active provider fails or times out', async () => {
        const options = getMultiInfiniteQueryPageableFetchOptions<string, StringPage>(
            ['feed'],
            [
                {
                    key: 'failed',
                    queryFn: () => Promise.reject(new Error('failed')),
                },
                {
                    key: 'timed-out',
                    timeout: 10,
                    queryFn: () => new Promise(() => undefined),
                },
            ],
            { throwOnAllFailed: true },
        );

        const error: AllPageableQueriesFailedError = await options
            .queryFn({ pageParam: options.initialPageParam })
            .then(
                () => {
                    throw new Error('expected a rejection');
                },
                (e) => e,
            );

        expect(error).toBeInstanceOf(AllPageableQueriesFailedError);
        expect(error.message).toBe('All pageable queries failed. (failed: Error, timed-out: TimeoutError)');
        expect(error.failures).toEqual([
            { key: 'failed', error: new Error('failed') },
            { key: 'timed-out', error: expect.objectContaining({ name: 'TimeoutError' }) },
        ]);
    });

    test('clears a provider deadline when the provider settles early', async () => {
        const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');
        const options = getMultiInfiniteQueryPageableFetchOptions<string, StringPage>(
            ['feed'],
            [
                {
                    key: 'fast',
                    timeout: 1_000,
                    queryFn: () => Promise.resolve(createStringPage('fast')),
                },
            ],
        );

        await options.queryFn({ pageParam: options.initialPageParam });

        expect(clearTimeoutSpy).toHaveBeenCalledOnce();
    });

    test('clears a provider deadline when the provider throws synchronously', async () => {
        const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');
        const options = getMultiInfiniteQueryPageableFetchOptions<string, StringPage>(
            ['feed'],
            [
                {
                    key: 'failed',
                    timeout: 1_000,
                    queryFn: () => {
                        throw new Error('failed synchronously');
                    },
                },
            ],
            { throwOnAllFailed: true },
        );

        await expect(options.queryFn({ pageParam: options.initialPageParam })).rejects.toThrow(
            'All pageable queries failed.',
        );

        expect(clearTimeoutSpy).toHaveBeenCalledOnce();
    });

    test('retains a failed provider cursor for one bounded retry while advancing successful providers', async () => {
        const failedIndicator = createIndicator(undefined, 'failed-cursor', 10);
        const successfulIndicator = createIndicator(undefined, 'successful-cursor', 10);
        const successfulNextIndicator = createIndicator(undefined, 'successful-next', 10);
        const options = getMultiInfiniteQueryPageableFetchOptions<string, StringPage>(
            ['feed'],
            [
                {
                    key: 'failed',
                    initialPageParam: failedIndicator,
                    queryFn: () => Promise.reject(new Error('temporarily unavailable')),
                },
                {
                    key: 'successful',
                    initialPageParam: successfulIndicator,
                    queryFn: ({ indicator }) =>
                        Promise.resolve(
                            createPageable(['successful'], indicator ?? createIndicator(), successfulNextIndicator),
                        ),
                },
            ],
        );

        const result = await options.queryFn({ pageParam: options.initialPageParam });
        const nextPageParams = JSON.parse(result.nextIndicator?.id ?? '{}');

        expect(nextPageParams).toEqual({
            failed: { ...failedIndicator, failureCount: 1 },
            successful: successfulNextIndicator,
        });
    });

    test('removes only providers that successfully report no next cursor', async () => {
        const failedIndicator = createIndicator(undefined, 'failed-cursor', 10);
        const exhaustedIndicator = createIndicator(undefined, 'exhausted-cursor', 10);
        const options = getMultiInfiniteQueryPageableFetchOptions<string, StringPage>(
            ['feed'],
            [
                {
                    key: 'failed',
                    initialPageParam: failedIndicator,
                    queryFn: () => Promise.reject(new Error('temporarily unavailable')),
                },
                {
                    key: 'exhausted',
                    initialPageParam: exhaustedIndicator,
                    queryFn: ({ indicator }) => Promise.resolve(createStringPage('exhausted', indicator)),
                },
            ],
        );

        const result = await options.queryFn({ pageParam: options.initialPageParam });
        const nextPageParams = JSON.parse(result.nextIndicator?.id ?? '{}');

        expect(nextPageParams).toEqual({ failed: { ...failedIndicator, failureCount: 1 } });
    });

    test('drops a failed-only cursor after one retry so automatic pagination terminates', async () => {
        const failed = vi.fn(() => Promise.reject(new Error('still unavailable')));
        const options = getMultiInfiniteQueryPageableFetchOptions<string, StringPage>(
            ['feed'],
            [
                {
                    key: 'failed',
                    initialPageParam: createIndicator(undefined, 'failed-cursor', 10),
                    queryFn: failed,
                },
                {
                    key: 'exhausted',
                    queryFn: ({ indicator }) => Promise.resolve(createStringPage('last-success', indicator)),
                },
            ],
            { throwOnAllFailed: true },
        );

        const firstPage = await options.queryFn({ pageParam: options.initialPageParam });
        const secondPageParam = options.getNextPageParam(firstPage);
        expect(secondPageParam).toBeDefined();

        const secondPage = await options.queryFn({ pageParam: secondPageParam! });
        expect(options.getNextPageParam(secondPage)).toBeUndefined();
        expect(failed).toHaveBeenCalledTimes(2);
    });
});

describe('useMultiInfiniteQueryPageable', () => {
    beforeEach(() => {
        useSuspenseInfiniteQuery.mockClear();
    });

    test('does not override query defaults with undefined optional values', () => {
        useMultiInfiniteQueryPageable<string, StringPage>(['feed'], [], () => [], {});

        const queryOptions = useSuspenseInfiniteQuery.mock.calls[0]?.[0] as unknown as {
            initialPageParam: string;
            queryFn: (options: { pageParam: string }) => Promise<StringPage>;
        };
        expect(queryOptions).not.toHaveProperty('staleTime');
        expect(queryOptions).not.toHaveProperty('gcTime');
        expect(queryOptions).not.toHaveProperty('initialData');
        expect(queryOptions).not.toHaveProperty('initialDataUpdatedAt');
    });

    test('preserves the supplied initial data timestamp', () => {
        useMultiInfiniteQueryPageable<string, StringPage>(['feed'], [], () => [], {
            initialDataUpdatedAt: 42,
        });

        const queryOptions = useSuspenseInfiniteQuery.mock.calls[0]?.[0];
        expect(queryOptions).toHaveProperty('initialDataUpdatedAt', 42);
    });

    test('passes query metadata through without changing other defaults', () => {
        useMultiInfiniteQueryPageable<string, StringPage>(['feed'], [], () => [], {
            meta: { rscSeededByProp: true },
        });

        const queryOptions = useSuspenseInfiniteQuery.mock.calls[0]?.[0];
        expect(queryOptions).toHaveProperty('meta', { rscSeededByProp: true });
        expect(queryOptions).not.toHaveProperty('staleTime');
    });

    test('forwards all-provider failure handling to the client query', async () => {
        useMultiInfiniteQueryPageable<string, StringPage>(
            ['feed'],
            [{ key: 'failed', queryFn: () => Promise.reject(new Error('unavailable')) }],
            () => [],
            { throwOnAllFailed: true },
        );

        const queryOptions = useSuspenseInfiniteQuery.mock.calls[0]?.[0] as unknown as {
            initialPageParam: string;
            queryFn: (options: { pageParam: string }) => Promise<StringPage>;
        };
        await expect(queryOptions.queryFn({ pageParam: queryOptions.initialPageParam })).rejects.toThrow(
            'All pageable queries failed.',
        );
    });
});
