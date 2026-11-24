'use client';

import { useEffect } from 'react';
import type { Swiper as SwiperClass } from 'swiper';

/**
 * Advances a carousel every `delay` ms while it is on screen, the tab is visible and,
 * with `pauseOnHover`, the pointer is not over it. Replaces Swiper's Autoplay module,
 * whose countdown runs a requestAnimationFrame loop every frame, even while paused.
 */
export function useSwiperAutoAdvance(
    swiper: SwiperClass | null,
    delay: number,
    { pauseOnHover = false }: { pauseOnHover?: boolean } = {},
) {
    useEffect(() => {
        const el = swiper?.el;
        if (!swiper || !el) return;

        let inView = false;
        let hovered = false;
        let timer: number | undefined;

        const schedule = () => {
            window.clearTimeout(timer);
            timer = undefined;
            if (swiper.destroyed || !inView || hovered || document.visibilityState !== 'visible') return;
            timer = window.setTimeout(() => swiper.slideNext(), delay);
        };
        const onEnter = () => {
            hovered = true;
            schedule();
        };
        const onLeave = () => {
            hovered = false;
            schedule();
        };

        const observer = new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            schedule();
        });
        observer.observe(el);
        // Restart the countdown after every change, swipes included.
        swiper.on('slideChange', schedule);
        document.addEventListener('visibilitychange', schedule);
        if (pauseOnHover) {
            el.addEventListener('pointerenter', onEnter);
            el.addEventListener('pointerleave', onLeave);
        }

        return () => {
            window.clearTimeout(timer);
            observer.disconnect();
            if (!swiper.destroyed) swiper.off('slideChange', schedule);
            document.removeEventListener('visibilitychange', schedule);
            el.removeEventListener('pointerenter', onEnter);
            el.removeEventListener('pointerleave', onLeave);
        };
    }, [swiper, delay, pauseOnHover]);
}
