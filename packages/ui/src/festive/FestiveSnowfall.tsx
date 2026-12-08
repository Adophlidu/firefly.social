'use client';

import { memo, useEffect, useRef, useSyncExternalStore } from 'react';

import { FESTIVE_BLIZZARD_EVENT, readBlizzardDuration } from '#/festive/festiveEvents.js';
import type { SnowIntensity, SnowTheme } from '#/festive/snow/budget.js';
import { SnowEngine } from '#/festive/snow/engine.js';
import { acquireFestiveLayer, releaseFestiveLayer } from '#/festive/snow/layerHost.js';
import type { ReadingSpan } from '#/festive/snow/math.js';

export type { SnowIntensity, SnowTheme } from '#/festive/snow/budget.js';
export type { ReadingSpan } from '#/festive/snow/math.js';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';
const RESIZE_DEBOUNCE_MS = 150;

/**
 * Stacking (root stacking context; the layers are direct children of <body>, see layerHost.ts):
 *   z 1  back snow: far + mid flakes and the gold motes. Under the app's `relative z-10` wrapper, so
 *        it shows in the margins around the 1265px frame and through the transparent page surfaces
 *        (dimmed over the reading column), never over opaque cards, sticky headers or menus.
 *   z 20 front snow: the sparse near flakes. Above the z-10 wrapper so the page sits inside the
 *        snowfall, below the closed wallet (z-30), the dock launchers (z-39), modals (z-40, portaled
 *        to <body>) and the open wallet / snackbars (z-50).
 * Both are pointer-events: none and aria-hidden.
 */
const BACK_Z_INDEX = 1;
const FRONT_Z_INDEX = 20;

function subscribeReducedMotion(onChange: () => void) {
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
}

/** prefers-reduced-motion, live; `true` on the server so nothing animated renders before the client knows. */
export function useReducedMotion() {
    return useSyncExternalStore(
        subscribeReducedMotion,
        () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
        () => true,
    );
}

function subscribeTheme(onChange: () => void) {
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
}

/** The theme as painted, for the `theme` prop: the apps keep `.dark` / `.light` on <html>. */
export function useDocumentSnowTheme(): SnowTheme {
    return useSyncExternalStore<SnowTheme>(
        subscribeTheme,
        () => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'),
        () => 'dark',
    );
}

function createCanvas(host: HTMLElement) {
    const canvas = document.createElement('canvas');
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    host.appendChild(canvas);
    return canvas;
}

export interface FestiveSnowfallProps {
    theme: SnowTheme;
    /**
     * `full`: three layers, gold motes, blizzards. `calm`: no in-front layer, no motes, thinner
     * back layers, blizzards ignored (trading and chart routes). `still`: one static frame.
     * prefers-reduced-motion always renders `still`.
     */
    intensity?: SnowIntensity;
    /** The warm firefly lights; off where the page paints its own atmosphere. */
    motes?: boolean;
    /** Horizontal span of the reading column in viewport px; flakes dim while they cross it. */
    getReadingSpan?: () => ReadingSpan | null;
}

/**
 * The Christmas skin's snowfall: a hand-written canvas 2D engine (snow/engine.ts) with parallax depth,
 * noise wind, scroll gusts, a pointer that brushes the near flakes aside and warm firefly lights.
 * Listens for `FESTIVE_BLIZZARD_EVENT` to whip up a short snow-globe storm.
 */
export const FestiveSnowfall = memo(function FestiveSnowfall({
    theme,
    intensity = 'full',
    motes = true,
    getReadingSpan,
}: FestiveSnowfallProps) {
    const reducedMotion = useReducedMotion();
    const engineRef = useRef<SnowEngine | null>(null);
    const spanRef = useRef(getReadingSpan);
    const initialRef = useRef({ theme, intensity, motes, reducedMotion });

    useEffect(() => {
        spanRef.current = getReadingSpan;
    }, [getReadingSpan]);

    useEffect(() => {
        const initial = initialRef.current;
        const instant = window.matchMedia(REDUCED_MOTION_QUERY).matches;

        const front = acquireFestiveLayer('snow-front', {
            className: 'festive-snow festive-snow-front',
            zIndex: FRONT_Z_INDEX,
            reducedMotion: instant,
            create: (host) => ({ state: createCanvas(host), dispose: () => {} }),
        });

        const back = acquireFestiveLayer('snow-back', {
            className: 'festive-snow festive-snow-back',
            zIndex: BACK_Z_INDEX,
            reducedMotion: instant,
            create: (host) => {
                const engine = new SnowEngine(createCanvas(host), front.state, {
                    ...initial,
                    getReadingSpan: () => spanRef.current?.() ?? null,
                });
                const root = document.documentElement;

                engine.resize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
                engine.start();

                let resizeTimer: number | null = null;
                const observer = new ResizeObserver(() => {
                    if (resizeTimer !== null) window.clearTimeout(resizeTimer);
                    resizeTimer = window.setTimeout(() => {
                        resizeTimer = null;
                        engine.resize(host.clientWidth, host.clientHeight);
                    }, RESIZE_DEBOUNCE_MS);
                });
                observer.observe(host);

                // The loop runs only while someone can see it. apps/web also mirrors visibility onto
                // <html data-hidden>, which may flip after visibilitychange, so both are watched.
                const syncVisibility = () => {
                    if (document.hidden || root.hasAttribute('data-hidden')) engine.stop();
                    else engine.start();
                };
                document.addEventListener('visibilitychange', syncVisibility);
                const hiddenObserver = new MutationObserver(syncVisibility);
                hiddenObserver.observe(root, { attributes: true, attributeFilter: ['data-hidden'] });

                const onScroll = () => engine.onScroll();
                window.addEventListener('scroll', onScroll, { passive: true });

                // Touch devices get no pointer listener at all: a finger is not a breeze.
                const finePointer = window.matchMedia(FINE_POINTER_QUERY).matches;
                const onPointer = (event: PointerEvent) => engine.onPointer(event.clientX, event.clientY);
                const onPointerLeave = () => engine.onPointerLeave();
                if (finePointer) {
                    window.addEventListener('pointermove', onPointer, { passive: true });
                    root.addEventListener('mouseleave', onPointerLeave);
                    window.addEventListener('blur', onPointerLeave);
                }

                const onBlizzard = (event: Event) => {
                    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return;
                    engine.triggerBlizzard(readBlizzardDuration(event instanceof CustomEvent ? event.detail : null));
                };
                window.addEventListener(FESTIVE_BLIZZARD_EVENT, onBlizzard);

                return {
                    state: engine,
                    dispose: () => {
                        if (resizeTimer !== null) window.clearTimeout(resizeTimer);
                        observer.disconnect();
                        hiddenObserver.disconnect();
                        document.removeEventListener('visibilitychange', syncVisibility);
                        window.removeEventListener('scroll', onScroll);
                        if (finePointer) {
                            window.removeEventListener('pointermove', onPointer);
                            root.removeEventListener('mouseleave', onPointerLeave);
                            window.removeEventListener('blur', onPointerLeave);
                        }
                        window.removeEventListener(FESTIVE_BLIZZARD_EVENT, onBlizzard);
                        engine.destroy();
                    },
                };
            },
        });

        engineRef.current = back.state;
        return () => {
            engineRef.current = null;
            // The engine keeps animating through the fade-out; the layer disposes it at the end.
            releaseFestiveLayer('snow-back');
            releaseFestiveLayer('snow-front');
        };
    }, []);

    useEffect(() => {
        engineRef.current?.update({ theme, intensity, motes, reducedMotion });
    }, [theme, intensity, motes, reducedMotion]);

    return null;
});
