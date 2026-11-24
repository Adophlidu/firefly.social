/// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import type { Swiper as SwiperClass } from 'swiper';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { useSwiperAutoAdvance } from '#/hooks/useSwiperAutoAdvance.js';

let observerCallback: ((entries: Array<{ isIntersecting: boolean }>) => void) | undefined;

class FakeIntersectionObserver {
    constructor(callback: typeof observerCallback) {
        observerCallback = callback;
    }
    observe() {}
    disconnect() {}
}

function createSwiper() {
    const handlers = new Map<string, () => void>();
    const swiper = {
        el: document.createElement('div'),
        destroyed: false,
        slideNext: vi.fn(() => handlers.get('slideChange')?.()),
        on: vi.fn((event: string, handler: () => void) => handlers.set(event, handler)),
        off: vi.fn((event: string) => handlers.delete(event)),
    };
    return swiper as typeof swiper & SwiperClass;
}

function setVisibility(state: DocumentVisibilityState) {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
    document.dispatchEvent(new Event('visibilitychange'));
}

describe('useSwiperAutoAdvance', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
        setVisibility('visible');
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        observerCallback = undefined;
    });

    test('advances on a timer only while on screen', () => {
        const swiper = createSwiper();
        renderHook(() => useSwiperAutoAdvance(swiper, 1000));

        vi.advanceTimersByTime(5000);
        expect(swiper.slideNext).not.toHaveBeenCalled();

        observerCallback?.([{ isIntersecting: true }]);
        vi.advanceTimersByTime(2000);
        expect(swiper.slideNext).toHaveBeenCalledTimes(2);

        observerCallback?.([{ isIntersecting: false }]);
        vi.advanceTimersByTime(5000);
        expect(swiper.slideNext).toHaveBeenCalledTimes(2);
    });

    test('stops while the tab is hidden', () => {
        const swiper = createSwiper();
        renderHook(() => useSwiperAutoAdvance(swiper, 1000));
        observerCallback?.([{ isIntersecting: true }]);

        setVisibility('hidden');
        vi.advanceTimersByTime(5000);
        expect(swiper.slideNext).not.toHaveBeenCalled();

        setVisibility('visible');
        vi.advanceTimersByTime(1000);
        expect(swiper.slideNext).toHaveBeenCalledTimes(1);
    });

    test('pauses under the pointer when asked to', () => {
        const swiper = createSwiper();
        renderHook(() => useSwiperAutoAdvance(swiper, 1000, { pauseOnHover: true }));
        observerCallback?.([{ isIntersecting: true }]);

        swiper.el.dispatchEvent(new Event('pointerenter'));
        vi.advanceTimersByTime(5000);
        expect(swiper.slideNext).not.toHaveBeenCalled();

        swiper.el.dispatchEvent(new Event('pointerleave'));
        vi.advanceTimersByTime(1000);
        expect(swiper.slideNext).toHaveBeenCalledTimes(1);
    });

    test('clears the timer on unmount', () => {
        const swiper = createSwiper();
        const { unmount } = renderHook(() => useSwiperAutoAdvance(swiper, 1000));
        observerCallback?.([{ isIntersecting: true }]);

        unmount();
        vi.advanceTimersByTime(5000);
        expect(swiper.slideNext).not.toHaveBeenCalled();
        expect(swiper.off).toHaveBeenCalledWith('slideChange', expect.any(Function));
    });
});
