/// @vitest-environment jsdom
import { useAbortController } from '@dimensiondev/hooks/useAbortController';
import { AbortError } from '@dimensiondev/utils/error';
import { renderHook } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

describe('useAbortController', () => {
    test('keeps the same controller across renders', () => {
        const { result, rerender } = renderHook(() => useAbortController());
        const controller = result.current.current;

        rerender();
        expect(result.current.current).toBe(controller);
    });

    test('abort() rejects the signal with an AbortError', () => {
        const { result } = renderHook(() => useAbortController());
        const signal = result.current.current.signal;

        result.current.current.abort();
        expect(signal?.aborted).toBe(true);
        expect(signal?.reason).toBeInstanceOf(AbortError);
    });

    test('renew() aborts the old signal and hands out a fresh one', () => {
        const { result } = renderHook(() => useAbortController());
        const oldSignal = result.current.current.signal;

        result.current.current.renew();
        const newSignal = result.current.current.signal;

        expect(oldSignal?.aborted).toBe(true);
        expect(newSignal).not.toBe(oldSignal);
        expect(newSignal?.aborted).toBe(false);
    });

    test('aborts the current signal on unmount', () => {
        const { result, unmount } = renderHook(() => useAbortController());
        result.current.current.renew();
        const signal = result.current.current.signal;

        unmount();
        expect(signal?.aborted).toBe(true);
        expect(signal?.reason).toBeInstanceOf(AbortError);
    });
});
