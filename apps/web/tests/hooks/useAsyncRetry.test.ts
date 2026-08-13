/// @vitest-environment jsdom
import { useAsyncRetry } from '@dimensiondev/hooks/useAsyncRetry';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

describe('useAsyncRetry', () => {
    test('runs on mount and retry re-runs after settle', async () => {
        let n = 0;
        const { result } = renderHook(() =>
            useAsyncRetry(async () => {
                n += 1;
                return n;
            }, []),
        );

        await waitFor(() => {
            expect(result.current.value).toBe(1);
        });

        await act(async () => {
            result.current.retry();
        });

        await waitFor(() => {
            expect(result.current.value).toBe(2);
        });
    });

    test('retry is a no-op while loading', async () => {
        let resolve!: (value: number) => void;
        const { result } = renderHook(() =>
            useAsyncRetry(
                () =>
                    new Promise<number>((r) => {
                        resolve = r;
                    }),
                [],
            ),
        );

        expect(result.current.loading).toBe(true);
        act(() => {
            result.current.retry();
        });
        expect(result.current.loading).toBe(true);

        await act(async () => {
            resolve(1);
        });
        await waitFor(() => {
            expect(result.current.value).toBe(1);
        });
    });
});
