'use client';

import { useLayoutEffect, useRef, useState } from 'react';

export interface TabIndicatorStyle {
    left: number;
    width: number;
    opacity: number;
}

const INDICATOR_TRANSITION =
    'left 0.28s cubic-bezier(0.16, 1, 0.3, 1), width 0.28s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.18s ease';

/** Map a tab button's visual box to the list's local px (handles ancestor scale transforms). */
function measureTab(list: HTMLElement, btn: HTMLElement) {
    const listRect = list.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const scale = list.offsetWidth > 0 ? listRect.width / list.offsetWidth : 1;

    return {
        left: (btnRect.left - listRect.left) / scale,
        width: btnRect.width / scale,
        opacity: 1,
    };
}

/** Measures the active tab button and returns a sliding indicator position. */
export function useTabIndicator<T extends string>(activeTab: T) {
    const listRef = useRef<HTMLDivElement>(null);
    const tabRefs = useRef(new Map<T, HTMLButtonElement>());
    const [indicator, setIndicator] = useState<TabIndicatorStyle>({ left: 0, width: 0, opacity: 0 });
    const [transitionEnabled, setTransitionEnabled] = useState(false);
    const readyRef = useRef(false);
    const activeTabRef = useRef(activeTab);
    activeTabRef.current = activeTab;

    const setTabRef = (tab: T) => (el: HTMLButtonElement | null) => {
        if (el) tabRefs.current.set(tab, el);
        else tabRefs.current.delete(tab);
    };

    useLayoutEffect(() => {
        const list = listRef.current;
        if (!list) return;

        const measure = () => {
            const btn = tabRefs.current.get(activeTabRef.current);
            if (!btn) return;
            setIndicator(measureTab(list, btn));
        };

        let raf = 0;
        if (!readyRef.current) {
            readyRef.current = true;
            measure();
            raf = requestAnimationFrame(() => setTransitionEnabled(true));
        } else {
            // Paint the previous indicator position first, then animate to the new tab.
            raf = requestAnimationFrame(measure);
        }

        // Absolute indicators don't scroll with overflow content — remeasure on scroll/resize.
        const ro = new ResizeObserver(measure);
        ro.observe(list);
        for (const btn of Array.from(tabRefs.current.values())) ro.observe(btn);
        list.addEventListener('scroll', measure, { passive: true });

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            list.removeEventListener('scroll', measure);
        };
    }, [activeTab]);

    const indicatorTransition = transitionEnabled ? INDICATOR_TRANSITION : 'none';

    return { listRef, setTabRef, indicator, indicatorTransition };
}
