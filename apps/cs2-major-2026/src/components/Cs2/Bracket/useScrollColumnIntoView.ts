'use client';

import { useLayoutEffect, useRef } from 'react';

/**
 * Puts the current round at the left edge of a horizontal bracket.
 * Skips when every column already fits, so a wide viewport is left alone.
 * Runs again only when the focused column changes, so a refetch does not
 * undo a manual scroll inside the same round.
 */
export function useScrollColumnIntoView(focusIndex: number) {
    const scrollerRef = useRef<HTMLDivElement>(null);
    const applied = useRef<number | null>(null);

    useLayoutEffect(() => {
        const scroller = scrollerRef.current;
        if (!scroller || applied.current === focusIndex) return;
        const column = scroller.querySelector<HTMLElement>(`[data-focus-column="${focusIndex}"]`);
        if (!column) return;
        applied.current = focusIndex;
        if (scroller.scrollWidth <= scroller.clientWidth) return;
        // Match scroll-padding-left so a snap column lands on its snap point, not under the inset.
        const paddingLeft = Number.parseFloat(getComputedStyle(scroller).scrollPaddingLeft);
        const pad = Number.isFinite(paddingLeft) ? paddingLeft : 0;
        const delta = column.getBoundingClientRect().left - scroller.getBoundingClientRect().left - pad;
        scroller.scrollLeft += delta;
    }, [focusIndex]);

    return scrollerRef;
}
