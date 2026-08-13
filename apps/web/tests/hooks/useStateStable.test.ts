/// @vitest-environment jsdom
import { useStateStable } from '@dimensiondev/hooks/useStateStable';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

describe('useStateStable', () => {
    test('returns the initial value on mount', () => {
        const { result } = renderHook(({ value }: { value: number }) => useStateStable(value), {
            initialProps: { value: 1 },
        });

        expect(result.current[0]).toBe(1);
    });

    test('updates once when the input value first changes', () => {
        const { result, rerender } = renderHook(({ value }: { value: number }) => useStateStable(value), {
            initialProps: { value: 1 },
        });

        rerender({ value: 2 });
        expect(result.current[0]).toBe(2);
    });

    test('ignores further changes after the first update', () => {
        const { result, rerender } = renderHook(({ value }: { value: number }) => useStateStable(value), {
            initialProps: { value: 1 },
        });

        rerender({ value: 2 });
        rerender({ value: 3 });
        rerender({ value: 4 });

        expect(result.current[0]).toBe(2);
    });

    test('exposes a setter that can override the stable value manually', () => {
        const { result } = renderHook(() => useStateStable(1));

        act(() => result.current[1](5));
        expect(result.current[0]).toBe(5);
    });
});
