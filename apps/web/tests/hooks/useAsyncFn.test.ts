/// @vitest-environment jsdom
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

describe('useAsyncFn', () => {
    test('sets loading then value, and returns the resolved result', async () => {
        const { result } = renderHook(() =>
            useAsyncFn(async (n: number) => {
                return n * 2;
            }, []),
        );

        expect(result.current[0].loading).toBe(false);

        let returned: number | undefined;
        await act(async () => {
            returned = await result.current[1](21);
        });

        expect(returned).toBe(42);
        expect(result.current[0]).toEqual({ loading: false, value: 42 });
    });

    test('throws on reject and records error (patched react-use behavior)', async () => {
        const boom = new Error('boom');
        const { result } = renderHook(() =>
            useAsyncFn(async () => {
                throw boom;
            }, []),
        );

        await expect(result.current[1]()).rejects.toThrow('boom');

        await waitFor(() => {
            expect(result.current[0].loading).toBe(false);
            expect(result.current[0].error).toBe(boom);
        });
    });
});
