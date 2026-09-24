/// @vitest-environment jsdom
import { useThrottledCallback } from '@dimensiondev/hooks/useThrottledCallback';
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

describe('useThrottledCallback', () => {
    let frames: Map<number, FrameRequestCallback>;
    let nextId: number;

    function flushFrame() {
        const pending = [...frames.values()];
        frames.clear();
        for (const callback of pending) callback(performance.now());
    }

    beforeEach(() => {
        frames = new Map();
        nextId = 1;
        vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
            const id = nextId++;
            frames.set(id, callback);
            return id;
        });
        vi.stubGlobal('cancelAnimationFrame', (id: number) => {
            frames.delete(id);
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('runs at most once per frame with the first call arguments', () => {
        const callback = vi.fn();
        const { result } = renderHook(() => useThrottledCallback(callback));

        result.current(1);
        result.current(2);
        result.current(3);
        expect(callback).not.toHaveBeenCalled();

        flushFrame();
        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback).toHaveBeenCalledWith(1);

        result.current(4);
        flushFrame();
        expect(callback).toHaveBeenCalledTimes(2);
        expect(callback).toHaveBeenLastCalledWith(4);
    });

    test('cancel drops the pending frame', () => {
        const callback = vi.fn();
        const { result } = renderHook(() => useThrottledCallback(callback));

        result.current();
        result.current.cancel();
        flushFrame();
        expect(callback).not.toHaveBeenCalled();

        // A new call can schedule again after cancel.
        result.current();
        flushFrame();
        expect(callback).toHaveBeenCalledTimes(1);
    });

    test('keeps a stable identity and calls the latest callback', () => {
        const first = vi.fn();
        const second = vi.fn();
        const { result, rerender } = renderHook(({ callback }) => useThrottledCallback(callback), {
            initialProps: { callback: first },
        });
        const throttled = result.current;

        rerender({ callback: second });
        expect(result.current).toBe(throttled);

        result.current();
        flushFrame();
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledTimes(1);
    });
});
