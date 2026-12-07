'use client';

import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { useLayoutEffect, useRef } from 'react';

const SELECTED_SELECTOR = ':scope > [aria-current="page"], :scope > [aria-pressed="true"]';
const READY_ATTRIBUTE = 'data-indicator-ready';

// The edge facing the target chip leads and the other one trails, so the block stretches in flight.
const LEADING_EDGE = { type: 'spring', stiffness: 700, damping: 30 } as const;
const TRAILING_EDGE = { type: 'spring', stiffness: 210, damping: 22 } as const;
const MORPH_DURATION = 0.55;

/**
 * The selected block of an `animated` FilterChips strip. It sits on the selected chip and, when the
 * selection moves, travels to the new chip as a stretched bubble before settling back into the chip
 * shape. Until it has measured a chip the strip has no `data-indicator-ready`, and the selected chip
 * paints its own background.
 */
function resolveChipKey(chip: HTMLElement) {
    // Prefer href so a remounted link for the same tab is still "the same" chip; falling back to
    // the label covers button chips that have no href.
    return chip.getAttribute('href') ?? chip.textContent ?? '';
}

export function FilterChipsIndicator() {
    const ref = useRef<HTMLSpanElement>(null);
    const selectedRef = useRef<HTMLElement | null>(null);
    // Selection identity across remounts (DOM nodes are replaced; href/label are not).
    const selectedKeyRef = useRef<string | null>(null);
    // Where the block is heading, which is not where it is while a move is in flight.
    const targetRef = useRef<{ left: number; right: number } | null>(null);
    const reduceMotion = useReducedMotion();

    const left = useMotionValue(0);
    const right = useMotionValue(0);
    const top = useMotionValue(0);
    const height = useMotionValue(0);
    const radius = useMotionValue(0);
    const scaleY = useMotionValue(1);
    const width = useMotionValue(0);

    // Derived by hand, and recomputed on every (re)subscription: a derived motion value drops the
    // update that is pending when its effects are torn down and replayed (Strict Mode, a Suspense
    // reveal), which left the block zero-wide on a chip that was selected from the start.
    useLayoutEffect(() => {
        const update = () => width.set(Math.max(0, right.get() - left.get()));
        update();
        const stopLeft = left.on('change', update);
        const stopRight = right.on('change', update);
        return () => {
            stopLeft();
            stopRight();
        };
    }, [left, right, width]);

    // No dependency list: the selection lives in the chips' attributes, so every render of the strip re-measures.
    useLayoutEffect(() => {
        const container = ref.current?.parentElement;
        if (!container) return;

        const sync = () => {
            // A strip with no selection, or several, keeps the chips' own backgrounds.
            const selected = container.querySelectorAll<HTMLElement>(SELECTED_SELECTOR);
            const chip = selected.length === 1 ? selected[0] : null;
            if (!chip) {
                selectedRef.current = null;
                selectedKeyRef.current = null;
                targetRef.current = null;
                container.removeAttribute(READY_ATTRIBUTE);
                return;
            }

            const nextLeft = chip.offsetLeft;
            const nextRight = nextLeft + chip.offsetWidth;
            const chipRadius = Math.min(
                Number.parseFloat(getComputedStyle(chip).borderTopLeftRadius) || 0,
                chip.offsetHeight / 2,
            );
            top.set(chip.offsetTop);
            height.set(chip.offsetHeight);

            const chipKey = resolveChipKey(chip);
            const previousKey = selectedKeyRef.current;
            selectedRef.current = chip;
            selectedKeyRef.current = chipKey;
            const target = targetRef.current;
            targetRef.current = { left: nextLeft, right: nextRight };
            const moved = !target || Math.abs(nextLeft - target.left) > 1 || Math.abs(nextRight - target.right) > 1;
            // Key, not DOM node: a Suspense/load remount replaces the node and would otherwise
            // play the stretch animation across neighbours (unselected chips flashing highlight).
            const travels = previousKey !== null && previousKey !== chipKey && moved && !reduceMotion;

            if (!travels) {
                // First paint, a resize or a font swap: follow the chip without a show. An unchanged
                // target is left alone so the observer's own first callback cannot cut a move short.
                if (moved) {
                    left.jump(nextLeft);
                    right.jump(nextRight);
                    radius.jump(chipRadius);
                    scaleY.jump(1);
                }
                container.setAttribute(READY_ATTRIBUTE, '');
                return;
            }

            const movingRight = nextLeft > left.get();
            animate(left, nextLeft, movingRight ? TRAILING_EDGE : LEADING_EDGE);
            animate(right, nextRight, movingRight ? LEADING_EDGE : TRAILING_EDGE);
            animate(radius, [radius.get(), chip.offsetHeight / 2, chip.offsetHeight / 2, chipRadius], {
                duration: MORPH_DURATION,
                times: [0, 0.25, 0.7, 1],
            });
            animate(scaleY, [scaleY.get(), 0.7, 1.1, 1], {
                duration: MORPH_DURATION,
                times: [0, 0.3, 0.75, 1],
            });
        };

        sync();

        // jsdom (and rare SSR paths) have no ResizeObserver; first paint still syncs above.
        if (typeof ResizeObserver === 'undefined') return;

        const observer = new ResizeObserver(sync);
        observer.observe(container);
        if (selectedRef.current) observer.observe(selectedRef.current);
        return () => observer.disconnect();
    });

    useLayoutEffect(() => {
        const container = ref.current?.parentElement;
        return () => container?.removeAttribute(READY_ATTRIBUTE);
    }, []);

    return (
        <motion.span
            ref={ref}
            aria-hidden
            className="bg-highlight pointer-events-none absolute left-0 top-0 -z-10 !m-0 opacity-0 group-data-[indicator-ready]/chips:opacity-100"
            style={{ x: left, y: top, width, height, borderRadius: radius, scaleY }}
        />
    );
}
