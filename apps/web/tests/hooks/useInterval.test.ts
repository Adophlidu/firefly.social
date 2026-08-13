/// @vitest-environment jsdom
import { useInterval } from '@dimensiondev/hooks/useInterval';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

describe('useInterval', () => {
    test('ticks while delay is a number and pauses when delay is null', () => {
        vi.useFakeTimers();
        const callback = vi.fn();
        const { rerender } = renderHook(({ delay }: { delay: number | null }) => useInterval(callback, delay), {
            initialProps: { delay: 1000 as number | null },
        });

        act(() => {
            vi.advanceTimersByTime(1000);
        });
        expect(callback).toHaveBeenCalledTimes(1);

        rerender({ delay: null });
        act(() => {
            vi.advanceTimersByTime(3000);
        });
        expect(callback).toHaveBeenCalledTimes(1);

        vi.useRealTimers();
    });

    test('does not restart the timer when only the callback identity changes', () => {
        vi.useFakeTimers();
        const first = vi.fn();
        const second = vi.fn();
        const { rerender } = renderHook(({ callback }: { callback: () => void }) => useInterval(callback, 1000), {
            initialProps: { callback: first },
        });

        act(() => {
            vi.advanceTimersByTime(500);
        });
        rerender({ callback: second });
        act(() => {
            vi.advanceTimersByTime(500);
        });
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledTimes(1);

        vi.useRealTimers();
    });
});
