/// @vitest-environment jsdom

import { afterEach, describe, expect, test, vi } from 'vitest';

import { runWhenIdle } from '#/helpers/runWhenIdle.js';

afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe('runWhenIdle', () => {
    test('schedules through requestIdleCallback with a timeout and cancels through cancelIdleCallback', () => {
        const requestIdleCallback = vi.fn(() => 42);
        const cancelIdleCallback = vi.fn();
        vi.stubGlobal('requestIdleCallback', requestIdleCallback);
        vi.stubGlobal('cancelIdleCallback', cancelIdleCallback);
        const task = vi.fn();

        const cancel = runWhenIdle(task);
        expect(requestIdleCallback).toHaveBeenCalledWith(task, { timeout: 5000 });
        expect(task).not.toHaveBeenCalled();

        cancel();
        expect(cancelIdleCallback).toHaveBeenCalledWith(42);
    });

    test('falls back to a timer when requestIdleCallback is missing', () => {
        vi.useFakeTimers();
        vi.stubGlobal('requestIdleCallback', undefined);
        const task = vi.fn();

        runWhenIdle(task);
        vi.advanceTimersByTime(999);
        expect(task).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(task).toHaveBeenCalledTimes(1);
    });

    test('the timer fallback can be cancelled', () => {
        vi.useFakeTimers();
        vi.stubGlobal('requestIdleCallback', undefined);
        const task = vi.fn();

        runWhenIdle(task)();
        vi.advanceTimersByTime(5000);
        expect(task).not.toHaveBeenCalled();
    });
});
