/// @vitest-environment jsdom
import { useAsync } from '@dimensiondev/hooks/useAsync';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

describe('useAsync', () => {
    test('runs on mount and exposes the resolved value', async () => {
        const { result } = renderHook(() => useAsync(async () => 7, []));

        expect(result.current.loading).toBe(true);
        await waitFor(() => {
            expect(result.current).toEqual({ loading: false, value: 7 });
        });
    });

    test('records error from a rejected promise (patched react-use behavior)', async () => {
        const boom = new Error('boom');
        const { result } = renderHook(() =>
            useAsync(async () => {
                throw boom;
            }, []),
        );

        await waitFor(() => {
            expect(result.current.loading).toBe(false);
        });
        expect(result.current.error).toBe(boom);
    });
});
