/// @vitest-environment jsdom
import { useCountdown } from '@dimensiondev/hooks/useCountdown';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

describe('useCountdown', () => {
    test('does not tick until startCountdown and stopCountdown identity is stable', () => {
        vi.useFakeTimers();
        const { result } = renderHook(() =>
            useCountdown({ countStart: 3, countStop: 0, intervalMs: 1000, isIncrement: false }),
        );

        const start = result.current[1].startCountdown;
        expect(result.current[0]).toBe(3);

        act(() => {
            vi.advanceTimersByTime(2000);
        });
        expect(result.current[0]).toBe(3);

        act(() => {
            result.current[1].startCountdown();
        });
        expect(result.current[1].startCountdown).toBe(start);

        act(() => {
            vi.advanceTimersByTime(1000);
        });
        expect(result.current[0]).toBe(2);

        vi.useRealTimers();
    });

    test('stops at countStop and resetCountdown restores countStart', () => {
        vi.useFakeTimers();
        const { result } = renderHook(() =>
            useCountdown({ countStart: 2, countStop: 0, intervalMs: 1000, isIncrement: false }),
        );

        act(() => {
            result.current[1].startCountdown();
        });
        act(() => {
            vi.advanceTimersByTime(3000);
        });
        expect(result.current[0]).toBe(0);

        act(() => {
            vi.advanceTimersByTime(2000);
        });
        expect(result.current[0]).toBe(0);

        act(() => {
            result.current[1].resetCountdown();
        });
        expect(result.current[0]).toBe(2);

        act(() => {
            vi.advanceTimersByTime(2000);
        });
        expect(result.current[0]).toBe(2);

        vi.useRealTimers();
    });

    test('increments from countStart to countStop', () => {
        vi.useFakeTimers();
        const { result } = renderHook(() =>
            useCountdown({ countStart: 0, countStop: 2, intervalMs: 1000, isIncrement: true }),
        );

        act(() => {
            result.current[1].startCountdown();
        });
        act(() => {
            vi.advanceTimersByTime(2000);
        });
        expect(result.current[0]).toBe(2);

        vi.useRealTimers();
    });
});
