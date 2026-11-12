'use client';

import { useThrottledCallback } from '@dimensiondev/hooks/useThrottledCallback';
import { type RefObject, type UIEvent, useCallback, useEffect, useState } from 'react';

const HORIZONTAL_SCROLL_PAGE_RATIO = 0.75;

function getNextScrollLeft(element: HTMLElement, direction: 'left' | 'right'): number {
    const maxScroll = Math.max(0, element.scrollWidth - element.clientWidth);
    const step = element.clientWidth * HORIZONTAL_SCROLL_PAGE_RATIO;

    if (direction === 'left') return Math.max(0, element.scrollLeft - step);
    return Math.min(maxScroll, element.scrollLeft + step);
}

export interface ScrollArrows {
    /** Hide the "scroll left" affordance (already at the start, or nothing overflows). */
    hiddenLeft: boolean;
    /** Hide the "scroll right" affordance (already at the end, or nothing overflows). */
    hiddenRight: boolean;
    /** Smoothly page the container ~75% of its width in the given direction. */
    scrollBy: (direction: 'left' | 'right') => void;
    /** Wire onto the scroll container's `onScroll`. */
    onScroll: (event: UIEvent<HTMLElement>) => void;
    /** Re-measure after the container's children change (ResizeObserver only sees box size). */
    refresh: () => void;
}

/**
 * Tracks whether a horizontally scrollable element still has content off either
 * edge, and exposes a smooth page-scroll action. Lets a tab bar / category row
 * render left+right scroll arrows only when they are actually useful.
 */
export function useScrollArrows(ref: RefObject<HTMLElement | null>): ScrollArrows {
    const [hiddenLeft, setHiddenLeft] = useState(true);
    const [hiddenRight, setHiddenRight] = useState(true);

    const update = useCallback((element: HTMLElement) => {
        if (element.scrollWidth <= element.clientWidth) {
            setHiddenLeft(true);
            setHiddenRight(true);
            return;
        }
        setHiddenLeft(element.scrollLeft <= 0);
        setHiddenRight(Math.round(element.scrollLeft) >= Math.trunc(element.scrollWidth - element.clientWidth));
    }, []);

    const throttledUpdate = useThrottledCallback(update);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        update(element);

        // A web font swapping in widens the items without resizing the container, so the
        // container's box alone misses it: watch the items and font loads too. Otherwise the
        // right arrow stays hidden over a clipped last tab ("Farcaste", #11852).
        const onFontsLoaded = () => update(element);
        document.fonts?.addEventListener('loadingdone', onFontsLoaded);

        let observer: ResizeObserver | undefined;
        if (typeof ResizeObserver !== 'undefined') {
            observer = new ResizeObserver(() => update(element));
            observer.observe(element);
            for (const child of Array.from(element.children)) observer.observe(child);
        }

        return () => {
            document.fonts?.removeEventListener('loadingdone', onFontsLoaded);
            observer?.disconnect();
        };
    }, [ref, update]);

    const refresh = useCallback(() => {
        const element = ref.current;
        if (element) update(element);
    }, [ref, update]);

    const scrollBy = useCallback(
        (direction: 'left' | 'right') => {
            const element = ref.current;
            if (!element) return;
            element.scrollTo({ behavior: 'smooth', left: getNextScrollLeft(element, direction) });
        },
        [ref],
    );

    const onScroll = useCallback(
        (event: UIEvent<HTMLElement>) => throttledUpdate(event.currentTarget),
        [throttledUpdate],
    );

    return { hiddenLeft, hiddenRight, scrollBy, onScroll, refresh };
}
