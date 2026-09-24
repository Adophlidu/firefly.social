/// @vitest-environment jsdom
import { useLongPress } from '@dimensiondev/hooks/useLongPress';
import { renderHook } from '@testing-library/react';
import type { MouseEvent, TouchEvent } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

function touch(clientX: number, clientY: number) {
    return { touches: [{ clientX, clientY }] } as unknown as TouchEvent;
}

function click() {
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    return { event, asMouse: event as unknown as MouseEvent };
}

describe('useLongPress', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test('fires after the delay while the touch is held', () => {
        const onLongPress = vi.fn();
        const { result } = renderHook(() => useLongPress(onLongPress, { delay: 300 }));

        result.current.onTouchStart(touch(0, 0));
        vi.advanceTimersByTime(299);
        expect(onLongPress).not.toHaveBeenCalled();

        vi.advanceTimersByTime(1);
        expect(onLongPress).toHaveBeenCalledTimes(1);
    });

    test('does not fire when released early', () => {
        const onLongPress = vi.fn();
        const { result } = renderHook(() => useLongPress(onLongPress));

        result.current.onTouchStart(touch(0, 0));
        vi.advanceTimersByTime(200);
        result.current.onTouchEnd();
        vi.advanceTimersByTime(1000);
        expect(onLongPress).not.toHaveBeenCalled();
    });

    test('movement beyond the threshold cancels, small jitter does not', () => {
        const onLongPress = vi.fn();
        const { result } = renderHook(() => useLongPress(onLongPress, { moveThreshold: 10 }));

        result.current.onTouchStart(touch(100, 100));
        result.current.onTouchMove(touch(105, 108));
        vi.advanceTimersByTime(500);
        expect(onLongPress).toHaveBeenCalledTimes(1);

        result.current.onTouchStart(touch(100, 100));
        result.current.onTouchMove(touch(100, 111));
        vi.advanceTimersByTime(500);
        expect(onLongPress).toHaveBeenCalledTimes(1);
    });

    test('suppresses only the click that follows a fired long-press', () => {
        const { result } = renderHook(() => useLongPress(vi.fn()));

        result.current.onTouchStart(touch(0, 0));
        vi.advanceTimersByTime(500);
        result.current.onTouchEnd();

        const first = click();
        result.current.onClickCapture(first.asMouse);
        expect(first.event.preventDefault).toHaveBeenCalled();
        expect(first.event.stopPropagation).toHaveBeenCalled();

        const second = click();
        result.current.onClickCapture(second.asMouse);
        expect(second.event.preventDefault).not.toHaveBeenCalled();
    });

    test('a plain tap click is not suppressed', () => {
        const { result } = renderHook(() => useLongPress(vi.fn()));

        result.current.onTouchStart(touch(0, 0));
        result.current.onTouchEnd();

        const tap = click();
        result.current.onClickCapture(tap.asMouse);
        expect(tap.event.preventDefault).not.toHaveBeenCalled();
    });

    test('clears the pending timer on unmount', () => {
        const onLongPress = vi.fn();
        const { result, unmount } = renderHook(() => useLongPress(onLongPress));

        result.current.onTouchStart(touch(0, 0));
        unmount();
        vi.advanceTimersByTime(1000);
        expect(onLongPress).not.toHaveBeenCalled();
    });
});
