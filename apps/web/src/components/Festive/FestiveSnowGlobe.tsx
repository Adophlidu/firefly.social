'use client';

import { memo, useEffect, useRef } from 'react';

import { createClickStreak, createKeySequence, isEasterEggKey } from '#/helpers/festiveEasterEgg.js';
import { emitFestiveBlizzard, FESTIVE_BLIZZARD_DURATION_MS } from '#/helpers/festiveEvents.js';
import { createRateLimiter } from '#/helpers/festiveSound.js';

/**
 * The sidebar logo link. `data-festive="logo"` is the stable hook (requested from the logo's
 * owner); the aria-label/data-sidebar match keeps the egg working until it lands.
 */
const LOGO_SELECTOR = '[data-festive="logo"], [data-sidebar] header a[aria-label="Firefly"]';

interface Props {
    /** False on calm routes (trading, charts): the egg does nothing there, like the blizzard itself. */
    enabled?: boolean;
    onShake?: () => void;
}

/**
 * Snow-globe easter egg: five clicks on the sidebar logo within 2 s, or typing "snow" outside a
 * text field, starts a 6 s blizzard (FestiveAtmosphere's snow listens for the event) and blooms a
 * frost vignette at the edges of the screen, like looking into a shaken globe. The page itself is
 * never transformed: moving the app root would break every fixed element inside it.
 */
export const FestiveSnowGlobe = memo(function FestiveSnowGlobe({ enabled = true, onShake }: Props) {
    const overlayRef = useRef<HTMLDivElement>(null);
    // A ref, so a route change does not re-attach the listeners or reset the click streak.
    const enabledRef = useRef(enabled);
    useEffect(() => {
        enabledRef.current = enabled;
    }, [enabled]);

    useEffect(() => {
        const clickStreak = createClickStreak(5, 2000);
        const typed = createKeySequence('snow');
        // One blizzard at a time: re-triggers inside the running one are ignored.
        const allow = createRateLimiter(FESTIVE_BLIZZARD_DURATION_MS);
        let timer: ReturnType<typeof setTimeout> | undefined;

        const shake = () => {
            // Nothing may frost over a chart or an order form, and the snow ignores the blizzard there.
            if (!enabledRef.current) return;
            if (!allow(performance.now())) return;
            emitFestiveBlizzard();
            onShake?.();
            const overlay = overlayRef.current;
            if (!overlay || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            // Restart the CSS animation: drop the attribute, force a style flush, set it again.
            overlay.removeAttribute('data-active');
            void overlay.offsetWidth;
            overlay.setAttribute('data-active', '');
            clearTimeout(timer);
            timer = setTimeout(() => overlay.removeAttribute('data-active'), FESTIVE_BLIZZARD_DURATION_MS);
        };

        const onClick = (event: MouseEvent) => {
            try {
                const target = event.target instanceof Element ? event.target : null;
                if (!target?.closest(LOGO_SELECTOR)) return;
                if (clickStreak(performance.now())) shake();
            } catch {
                // Decoration only.
            }
        };

        const onKeyDown = (event: KeyboardEvent) => {
            try {
                const target = event.target instanceof HTMLElement ? event.target : null;
                if (!isEasterEggKey(event, target)) return;
                if (typed(event.key, performance.now())) shake();
            } catch {
                // Decoration only.
            }
        };

        // Bubble phase and passive: the logo link's own navigation and every key shortcut run first
        // and are never prevented.
        document.addEventListener('click', onClick, { passive: true });
        document.addEventListener('keydown', onKeyDown, { passive: true });
        return () => {
            clearTimeout(timer);
            document.removeEventListener('click', onClick);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [onShake]);

    return (
        <div ref={overlayRef} aria-hidden className="festive-globe">
            <div className="festive-globe__frost" />
            <div className="festive-globe__glint" />
        </div>
    );
});
