/// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { usePriceTrendFlash } from '#/hooks/usePriceTrendFlash.js';

describe('usePriceTrendFlash', () => {
    test('skips the first defined value', () => {
        vi.useFakeTimers();
        const { result, rerender } = renderHook(({ value }) => usePriceTrendFlash(value), {
            initialProps: { value: undefined as number | undefined },
        });

        act(() => {
            rerender({ value: 100 });
        });
        expect(result.current).toBe(undefined);

        vi.useRealTimers();
    });

    test('flashes up on increase and down on decrease', () => {
        vi.useFakeTimers();
        const { result, rerender } = renderHook(({ value }) => usePriceTrendFlash(value), {
            initialProps: { value: 100 as number | undefined },
        });

        act(() => {
            rerender({ value: 101 });
        });
        expect(result.current).toBe('up');

        act(() => {
            rerender({ value: 99 });
        });
        expect(result.current).toBe('down');

        vi.useRealTimers();
    });

    test('does not flash when the value is equal', () => {
        vi.useFakeTimers();
        const { result, rerender } = renderHook(({ value }) => usePriceTrendFlash(value), {
            initialProps: { value: 100 as number | undefined },
        });

        act(() => {
            rerender({ value: 100 });
        });
        expect(result.current).toBe(undefined);

        vi.useRealTimers();
    });

    test('clears the trend after the duration', () => {
        vi.useFakeTimers();
        const { result, rerender } = renderHook(({ value }) => usePriceTrendFlash(value), {
            initialProps: { value: 100 as number | undefined },
        });

        act(() => {
            rerender({ value: 101 });
        });
        expect(result.current).toBe('up');

        act(() => {
            vi.advanceTimersByTime(1000);
        });
        expect(result.current).toBe(undefined);

        vi.useRealTimers();
    });

    test('latest direction wins with a single reset timer on rapid ticks', () => {
        vi.useFakeTimers();
        const { result, rerender } = renderHook(({ value }) => usePriceTrendFlash(value), {
            initialProps: { value: 100 as number | undefined },
        });

        act(() => {
            rerender({ value: 101 });
        });
        expect(result.current).toBe('up');

        act(() => {
            vi.advanceTimersByTime(600);
        });
        act(() => {
            rerender({ value: 99 });
        });
        expect(result.current).toBe('down');

        // Past the first tick's deadline: the flash must survive because its timer was reset.
        act(() => {
            vi.advanceTimersByTime(500);
        });
        expect(result.current).toBe('down');

        act(() => {
            vi.advanceTimersByTime(500);
        });
        expect(result.current).toBe(undefined);

        vi.useRealTimers();
    });

    test('handles undefined → value → changed value sequence', () => {
        vi.useFakeTimers();
        const { result, rerender } = renderHook(({ value }) => usePriceTrendFlash(value), {
            initialProps: { value: undefined as number | undefined },
        });

        act(() => {
            rerender({ value: 100 });
        });
        expect(result.current).toBe(undefined);

        act(() => {
            rerender({ value: 103 });
        });
        expect(result.current).toBe('up');

        act(() => {
            rerender({ value: undefined });
        });
        expect(result.current).toBe(undefined);

        vi.useRealTimers();
    });

    test('resets tracking when resetKey changes', () => {
        vi.useFakeTimers();
        const { result, rerender } = renderHook(({ value, resetKey }) => usePriceTrendFlash(value, { resetKey }), {
            initialProps: { value: 3000 as number | undefined, resetKey: 'ethereum' },
        });

        // Token-page navigation reuses the instance; must not flash against the old token's price.
        act(() => {
            rerender({ value: 60000, resetKey: 'bitcoin' });
        });
        expect(result.current).toBe(undefined);

        act(() => {
            rerender({ value: 60005, resetKey: 'bitcoin' });
        });
        expect(result.current).toBe('up');

        vi.useRealTimers();
    });

    test('aborts an active flash when the value becomes undefined and does not restart on the next defined value', () => {
        vi.useFakeTimers();
        const { result, rerender } = renderHook(({ value }) => usePriceTrendFlash(value), {
            initialProps: { value: 100 as number | undefined },
        });

        act(() => {
            rerender({ value: 101 });
        });
        expect(result.current).toBe('up');

        // e.g. hovering the chart pauses tracking mid-flash
        act(() => {
            rerender({ value: undefined });
        });
        expect(result.current).toBe(undefined);

        act(() => {
            rerender({ value: 101 });
        });
        expect(result.current).toBe(undefined);

        vi.useRealTimers();
    });
});
