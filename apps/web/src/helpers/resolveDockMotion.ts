import type { CSSProperties } from 'react';

import { DOCK_LAUNCHER_SIZE, DOCK_PANEL_WIDTH } from '#/helpers/resolveDockLayout.js';

/**
 * Motion shared by the windows docked in the bottom-right corner (Firefly Wallet, Firefly AI, DM)
 * and their launchers. Everything moves over the same 300ms ease and only through `transform` and
 * `opacity`, so a window collapsing, the launchers making room and the wallet opening beside them
 * stay in step and on the compositor.
 *
 * A window collapses into its launcher: its content fades out, its shell shrinks (uniformly, never
 * to zero: iOS WebKit suspends iframes composited at zero scale) onto the launcher's center, and
 * for the last few frames the shell fades out while the launcher fades in on the same spot, so the
 * two are never seen apart. Expanding runs the same path backwards. A window with no launcher to
 * go to (hidden by the layout, or opened before it ever had one) slides below the bottom edge.
 */
export const DOCK_MOTION_MS = 300;
/** Crossfade between the shrunk shell and its launcher, at the end of a collapse (start of an expand). */
export const DOCK_HANDOFF_MS = 80;

const EASE = 'ease';
/** `DockPanel`'s shell height (the wallet drawer's is a plain 600px). */
const PANEL_HEIGHT = 'min(600px, 100dvh - 32px)';
/** Tallest a shell gets: `DockPanel` caps at 600px, the wallet drawer is 600px. */
const MAX_PANEL_HEIGHT = 600;
/**
 * Shrunk so the whole shell (at most 600px tall, 385px wide) fits inside the launcher it lands on:
 * a shell scaled to the launcher's width would stay taller than it and stick out into the gap
 * above, next to the launcher stacked there, while the two hand over.
 */
const COLLAPSED_SCALE = DOCK_LAUNCHER_SIZE / Math.max(MAX_PANEL_HEIGHT, DOCK_PANEL_WIDTH);

/** Where a hidden window waits, in px from the container's inset edge (right) and bottom. */
export type DockMotionTarget =
    /**
     * Shrunk onto a launcher; `panelOffset` is where the window's own column sits, `panelHeight`
     * the shell's CSS height when it is not `DockPanel`'s.
     */
    | { type: 'launcher'; panelOffset: number; right: number; bottom: number; panelHeight?: string }
    /** Below the bottom edge. */
    | { type: 'slide' };

/**
 * The shell's transform while collapsed onto a launcher. With `transform-origin: bottom right` the
 * scaled shell keeps its bottom-right corner, so it only has to move by the gap between the two
 * centers (the scaled shell is narrower than the launcher); the vertical one depends on the shell's height, which follows the viewport, so it stays
 * a CSS `calc`. The launcher sits above a page's fixed bottom bar, the window does not.
 */
export function resolveDockCollapsedTransform(target: Extract<DockMotionTarget, { type: 'launcher' }>) {
    const half = DOCK_LAUNCHER_SIZE / 2;
    // The scaled shell's center sits half its scaled width in from its right edge.
    const x = target.panelOffset - target.right - (half - (DOCK_PANEL_WIDTH * COLLAPSED_SCALE) / 2);
    const y = `calc(${target.panelHeight ?? PANEL_HEIGHT} * ${COLLAPSED_SCALE / 2} - ${target.bottom + half}px - var(--mobile-bottom-bar-height, 0px))`;
    return `translate(${x}px, ${y}) scale(${COLLAPSED_SCALE})`;
}

/** Styles of a window's shell and of its content for one state. */
export function resolveDockWindowMotion(isShown: boolean, target: DockMotionTarget) {
    const handoffDelay = DOCK_MOTION_MS - DOCK_HANDOFF_MS;
    let shell: CSSProperties;
    if (isShown) {
        // Expanding from a launcher: the shell appears where the launcher was, in the first frames.
        shell = {
            transform: 'none',
            opacity: 1,
            transition: `transform ${DOCK_MOTION_MS}ms ${EASE}, opacity ${DOCK_HANDOFF_MS}ms ${EASE}`,
        };
    } else if (target.type === 'launcher') {
        shell = {
            transform: resolveDockCollapsedTransform(target),
            opacity: 0,
            transition: `transform ${DOCK_MOTION_MS}ms ${EASE}, opacity ${DOCK_HANDOFF_MS}ms ${EASE} ${handoffDelay}ms`,
        };
    } else {
        // Fully opaque: a fading shell sliding across the page reads as a smear.
        shell = { transform: 'translateY(100%)', opacity: 1, transition: `transform ${DOCK_MOTION_MS}ms ${EASE}` };
    }

    // Content leaves first and arrives last, so the shell moves empty and stays clean.
    const content: CSSProperties = isShown
        ? { opacity: 1, transition: `opacity 150ms ${EASE} 150ms` }
        : { opacity: 0, transition: `opacity 100ms ${EASE}` };

    return { shell, content };
}

/**
 * Styles of a launcher's slot (its place in the stack, moved by transform) and of its button (shown
 * or handed over to its expanded window).
 */
export function resolveDockLauncherMotion(right: number, bottom: number, isShown: boolean) {
    const slot: CSSProperties = {
        transform: `translate(${-right}px, ${-bottom}px)`,
        transition: `transform ${DOCK_MOTION_MS}ms ${EASE}`,
    };
    // Coming back it waits for its window to arrive; handing over it goes at once.
    const button: CSSProperties = isShown
        ? { opacity: 1, transition: `opacity ${DOCK_HANDOFF_MS}ms ${EASE} ${DOCK_MOTION_MS - DOCK_HANDOFF_MS}ms` }
        : { opacity: 0, transition: `opacity ${DOCK_HANDOFF_MS}ms ${EASE}` };
    return { slot, button };
}
