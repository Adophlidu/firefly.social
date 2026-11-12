import { resolveScrollDirection, type ScrollDirection } from '@dimensiondev/utils/resolveScrollDirection';
import { useEffect, useState } from 'react';

interface ScrollDirectionOptions {
    /** Pixels the page must travel before the direction flips. */
    threshold?: number;
    /** When false, nothing is observed and the result stays `up`. */
    enabled?: boolean;
}

/**
 * The direction the window is scrolling, for chrome that collapses on the way down and
 * comes back on the way up. Starts as `up` so SSR and the first paint show the full chrome.
 */
export function useScrollDirection({ threshold = 8, enabled = true }: ScrollDirectionOptions = {}): ScrollDirection {
    const [direction, setDirection] = useState<ScrollDirection>('up');

    useEffect(() => {
        if (!enabled) return;

        let current: ScrollDirection = 'up';
        let anchor = window.scrollY;
        let frame = 0;

        const update = () => {
            frame = 0;
            // Clamp so iOS rubber-banding past either end does not read as a reversal.
            const maxY = Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);
            const y = Math.min(Math.max(window.scrollY, 0), maxY);
            const next = resolveScrollDirection(current, anchor, y, threshold);
            if (y <= 0 || Math.abs(y - anchor) >= threshold) anchor = y;
            if (next === current) return;
            current = next;
            setDirection(next);
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (frame) cancelAnimationFrame(frame);
            // The next run starts from `up`; keep the state in step with it.
            setDirection('up');
        };
    }, [threshold, enabled]);

    return enabled ? direction : 'up';
}
