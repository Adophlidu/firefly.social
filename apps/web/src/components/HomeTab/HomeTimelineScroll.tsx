'use client';

import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { useLayoutEffect, useRef } from 'react';

import { usePathname } from '#/esm/navigation.js';
import {
    cancelTimelineSwitch,
    consumeLandedTimelineSwitch,
    isTimelineSwitchPending,
    landTimelineSwitch,
    markTimelineSwitch,
} from '#/helpers/timelineSwitchIntent.js';

/**
 * Switching between home timelines keeps each timeline's scroll position.
 *
 * Next keeps the timelines the user left in a hidden `<Activity>` (Cache Components), so a list and
 * its loaded pages survive the switch. What does not survive is the scroll position: every timeline
 * scrolls the same window. The tab links therefore navigate with `scroll={false}` and the components
 * here set the window scroll instead. Navigations that do not start from a tab (back/forward, the
 * sidebar, a post link) are left to Next.
 *
 * The components are plain functions on purpose: a `memo()` client component rendered by a server
 * component is remounted whenever its RSC payload arrives again, which would drop what it remembers.
 */

/**
 * How long a returned-to timeline is held in place. Content above the reader keeps moving for a
 * moment after the page is shown again: the "Show N posts" bar comes back with the next poll, and
 * rows lay out again once their effects have run.
 */
const SETTLE_MS = 2000;

/**
 * A timeline whose data was collected while it was hidden loads again from its first page. When the
 * document has become this much shorter than the place the reader left, that place is gone.
 */
const SHRUNK_PX = 200;

/** Input that means the reader took over the scroll. */
const USER_SCROLL_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

/** A row of the timeline and where it sat in the viewport when the reader left. */
interface ScrollAnchor {
    element: Element;
    top: number;
}

/** Whether the element is in the document and laid out; a detached or hidden one has no boxes. */
function isRendered(element: Element) {
    return element.getClientRects().length > 0;
}

/** Takes the anchor of the timeline on screen; set by its `HomeTimelineScrollMemory` while visible. */
let captureVisibleTimeline: (() => void) | null = null;

function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'instant' });
}

/**
 * A home timeline tab or pill was clicked and navigates this page to `pathname`: remember where the
 * reader is. A link to the timeline already on screen (the checked entry of the phone menu) goes to
 * its top, as it did when Next scrolled these links.
 */
export function beginTimelineSwitch(pathname: string) {
    const target = stripLocalePathname(pathname);
    if (target === stripLocalePathname(window.location.pathname)) {
        cancelTimelineSwitch();
        scrollToTop();
        return;
    }
    captureVisibleTimeline?.();
    markTimelineSwitch(target);
}

/**
 * Rendered by the home layout, before the timeline: a switch starts at the top. A timeline that
 * remembers a position then moves to it in the same commit (`HomeTimelineScrollMemory` renders after
 * this component, so its layout effect runs after this one).
 */
export function HomeTimelineScrollTop() {
    const pathname = usePathname();
    const previousPathname = useRef(pathname);

    useLayoutEffect(() => {
        if (previousPathname.current === pathname) return;
        previousPathname.current = pathname;
        if (landTimelineSwitch(pathname)) scrollToTop();
    }, [pathname]);

    return null;
}

/**
 * Rendered first by each home timeline page. Its effect is cleaned up when Next hides the page and
 * runs again when the page is shown, so its refs hold the position the reader left this timeline at.
 * They live exactly as long as the hidden page: once Next evicts it, the timeline starts at the top.
 *
 * The position is an element and its place in the viewport, not a scroll offset: what sits above
 * that element is not the same when the page comes back (see `SETTLE_MS`), so the same offset would
 * show different rows, a little further off on every switch.
 */
export function HomeTimelineScrollMemory() {
    const marker = useRef<HTMLDivElement>(null);
    const anchor = useRef<ScrollAnchor | null>(null);
    // The fallback when the anchor is gone, e.g. the list rendered other rows while hidden.
    const scrollTop = useRef<number | null>(null);

    useLayoutEffect(() => {
        const remembered = anchor.current;
        const rememberedScrollTop = scrollTop.current;
        const switched = consumeLandedTimelineSwitch();
        const target = switched && remembered && isRendered(remembered.element) ? remembered : null;

        const alignToAnchor = () => {
            if (!target) return;
            const offset = target.element.getBoundingClientRect().top - target.top;
            if (Math.abs(offset) >= 1) window.scrollBy({ top: offset, behavior: 'instant' });
        };

        const startOverIfShrunk = () => {
            if (rememberedScrollTop !== null && window.scrollY < rememberedScrollTop - SHRUNK_PX) scrollToTop();
        };

        if (target) {
            alignToAnchor();
        } else if (switched && rememberedScrollTop !== null) {
            window.scrollTo({ top: rememberedScrollTop, behavior: 'instant' });
            startOverIfShrunk();
        }

        let frame = 0;
        const stopSettling = () => {
            cancelAnimationFrame(frame);

            for (const type of USER_SCROLL_EVENTS) window.removeEventListener(type, stopSettling, true);
        };
        if (target) {
            const deadline = performance.now() + SETTLE_MS;
            const settle = () => {
                if (performance.now() > deadline) return stopSettling();
                if (!isRendered(target.element)) {
                    // The list replaced its rows, which it does when it loads again from scratch.
                    startOverIfShrunk();
                    return stopSettling();
                }
                alignToAnchor();
                frame = requestAnimationFrame(settle);
            };
            frame = requestAnimationFrame(settle);

            // Capturing: a handler below that stops propagation must not keep the hold alive.
            for (const type of USER_SCROLL_EVENTS) {
                window.addEventListener(type, stopSettling, { capture: true, passive: true });
            }
        }

        const capture = () => {
            scrollTop.current = window.scrollY;
            anchor.current = null;
            // At the top the reader is looking at the newest rows, not at a row to come back to: what
            // appears above the list later (the "Show N posts" bar) should stay in view.
            if (window.scrollY < 1) return;
            const rect = marker.current?.getBoundingClientRect();
            // The home column: the marker's parent holds the tabs and every kept timeline, of which
            // only the visible one has boxes.
            const column = marker.current?.parentElement;
            if (!rect || !column) return;
            // The row in the middle of the viewport: clear of the sticky header and of the tab bar.
            const hit = document.elementFromPoint(rect.left + rect.width / 2, window.innerHeight / 2);
            // Something else is on top there (a modal, a floating panel): keep the scroll offset only.
            if (!hit || !column.contains(hit)) return;
            // A whole list row survives re-renders; the node under the pointer may not.
            const element = hit.closest('[data-index]') ?? hit;
            anchor.current = { element, top: element.getBoundingClientRect().top };
        };
        captureVisibleTimeline = capture;

        // Not read in the cleanup: by then the page is already hidden and the document has shrunk.
        scrollTop.current = window.scrollY;
        const onScroll = () => {
            // The position was taken on the click that leaves. A scroll after it is not the reader's:
            // tapping the tab again before the timeline arrives jumps this page to the top.
            if (isTimelineSwitchPending()) return;
            scrollTop.current = window.scrollY;
            // An anchor is taken on the click that leaves; after any later scroll it is out of date.
            anchor.current = null;
        };
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => {
            stopSettling();
            window.removeEventListener('scroll', onScroll);
            if (captureVisibleTimeline === capture) captureVisibleTimeline = null;
        };
    }, []);

    // Zero-height: it only tells `capture` where the timeline's column is.
    return <div ref={marker} aria-hidden />;
}
