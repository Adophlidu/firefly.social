'use client';

import { cn } from '@dimensiondev/utils/cn';
import { type CSSProperties, memo, useEffect, useRef } from 'react';

import { isSwayAtRest, stepSway, swayPush, type SwayState } from '#/festive/garlandSway.js';

type BulbTone = 'gold' | 'ember' | 'cranberry' | 'pine' | 'frost';

interface Bulb {
    /** Horizontal position as a percentage of the garland's width. */
    x: number;
    /** Where the wire passes at `x`, in px from the top. */
    y: number;
    /** A slight tilt along the wire; bulbs mostly hang straight under gravity. */
    tilt: number;
    tone: BulbTone;
    /** Twinkle period and phase in seconds: every bulb differs so the string never pulses in sync. */
    period: number;
    delay: number;
}

/**
 * Three swags of a parabola (close enough to a catenary at this sag), pinned at the top edge.
 * The x axis is 0..1000 and is stretched to the sidebar's width (235px on md, 289px on lg); the
 * y axis is real pixels. The swags differ in span and sag so the string looks hung by hand.
 */
const WIRE_PATH = 'M0 1Q162 15 340 1Q516 22 680 1Q846 19 1000 1.5';

/**
 * Bulb positions sampled on WIRE_PATH (same parameters, see the swag control points). The first
 * swag hangs over the logo, so it carries bulbs only at its ends: the flame (13–26% of the width
 * in both sidebar widths) stays clear and the wire just passes above it.
 */
const BULBS: Bulb[] = [
    { x: 3.3, y: 3.5, tilt: 5, tone: 'gold', period: 4.6, delay: -1.2 },
    { x: 30.5, y: 3.5, tilt: -4, tone: 'cranberry', period: 5.8, delay: -3.9 },
    { x: 39.6, y: 6.6, tilt: 5, tone: 'pine', period: 3.8, delay: -0.4 },
    { x: 47.5, y: 11, tilt: 2, tone: 'gold', period: 6.4, delay: -2.7 },
    { x: 55.4, y: 10.9, tilt: -2, tone: 'frost', period: 4.2, delay: -5.1 },
    { x: 63.1, y: 6.4, tilt: -6, tone: 'ember', period: 5.2, delay: -1.9 },
    { x: 73, y: 5.6, tilt: 5, tone: 'cranberry', period: 3.6, delay: -2.2 },
    { x: 81.1, y: 9.7, tilt: 2, tone: 'gold', period: 6.8, delay: -4.4 },
    { x: 88.8, y: 9.5, tilt: -2, tone: 'pine', period: 4.9, delay: -0.9 },
    { x: 96, y: 5.5, tilt: -6, tone: 'frost', period: 5.5, delay: -3.3 },
];

/**
 * The lighter strand across the top of the content column's sticky header (variant="strand"):
 * four shallow swags over a ~600px column, so the wire never dips more than 7px and the tab labels
 * below stay clear. Bulbs hang near the pins and the middle of each swag, never over a long run.
 */
const STRAND_WIRE_PATH = 'M0 0.5Q125 8 250 0.5Q375 6 500 0.5Q625 8.5 750 0.5Q875 6.5 1000 0.5';

/** Sampled on STRAND_WIRE_PATH: bulbs at the middle and the shoulders of the swags. */
const STRAND_BULBS: Bulb[] = [
    { x: 4, y: 2.5, tilt: 6, tone: 'cranberry', period: 5.4, delay: -2.1 },
    { x: 12.5, y: 4.2, tilt: 1, tone: 'gold', period: 4.4, delay: -0.6 },
    { x: 21, y: 2.5, tilt: -6, tone: 'pine', period: 6.2, delay: -3.8 },
    { x: 37.5, y: 3.2, tilt: 1, tone: 'cranberry', period: 4.8, delay: -1.5 },
    { x: 50, y: 0.5, tilt: 0, tone: 'gold', period: 5.9, delay: -4.6 },
    { x: 62.5, y: 4.5, tilt: -1, tone: 'pine', period: 3.9, delay: -2.9 },
    { x: 79, y: 2.1, tilt: 6, tone: 'ember', period: 5.1, delay: -0.2 },
    { x: 87.5, y: 3.5, tilt: 1, tone: 'cranberry', period: 6.6, delay: -5.2 },
    { x: 96, y: 2.1, tilt: -6, tone: 'gold', period: 4.6, delay: -3.3 },
];

type BulbStyle = CSSProperties & Record<`--festive-${string}`, string>;

function bulbStyle(bulb: Bulb): BulbStyle {
    return {
        left: `${bulb.x}%`,
        top: `${bulb.y}px`,
        '--festive-bulb-tilt': `${bulb.tilt}deg`,
        '--festive-bulb-period': `${bulb.period}s`,
        '--festive-bulb-delay': `${bulb.delay}s`,
    };
}

export interface FestiveGarlandProps {
    /**
     * `sidebar` (default): the full string over the navigation sidebar's header. `strand`: a
     * lighter, shallower string as wide as its positioned parent, for the content column header.
     */
    variant?: 'sidebar' | 'strand';
    className?: string;
}

/** The pointer stirs the string only while it passes this close above or below it (px). */
const WIND_BAND_ABOVE = 14;
const WIND_BAND_BELOW = 34;

/**
 * A string of firefly lights hung along the top of the navigation sidebar while the Christmas
 * skin is on. Purely decorative: aria-hidden, no pointer events. A mouse passing along it is a
 * gust: the bulbs it crosses swing on their sockets and settle (garlandSway.ts). Styles (bulb
 * colours, glow, twinkle, reduced motion, themes) live in FestiveChrome.css under
 * `[data-festive='garland']`.
 */
export const FestiveGarland = memo(function FestiveGarland({ variant = 'sidebar', className }: FestiveGarlandProps) {
    const rootRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const root = rootRef.current;
        if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const bulbs = [...root.querySelectorAll<HTMLElement>("[data-festive-part='bulb']")];
        const states: SwayState[] = bulbs.map(() => ({ angle: 0, velocity: 0 }));
        let frame = 0;
        let lastFrame = 0;
        let lastX: number | null = null;

        const tick = (now: number) => {
            // A background tab resumes with one huge gap: cap the step so the bulbs do not jump.
            const dt = Math.min((now - lastFrame) / 1000, 1 / 30);
            lastFrame = now;
            let moving = false;
            for (let i = 0; i < bulbs.length; i += 1) {
                const state = states[i];
                stepSway(state, dt);
                if (isSwayAtRest(state)) {
                    state.angle = 0;
                    state.velocity = 0;
                    bulbs[i].style.removeProperty('--festive-bulb-sway');
                } else {
                    moving = true;
                    // The state is positive for a push to the right; CSS rotation is clockwise, which
                    // would carry the hanging end left, so the sign flips here.
                    bulbs[i].style.setProperty('--festive-bulb-sway', `${(-state.angle).toFixed(2)}deg`);
                }
            }
            frame = moving ? requestAnimationFrame(tick) : 0;
        };

        const onPointerMove = (event: PointerEvent) => {
            // The garland takes no pointer events itself, so the window tells it where the mouse is.
            if (event.pointerType !== 'mouse') return;
            const rect = root.getBoundingClientRect();
            const inBand =
                rect.width > 0 &&
                event.clientY >= rect.top - WIND_BAND_ABOVE &&
                event.clientY <= rect.bottom + WIND_BAND_BELOW &&
                event.clientX >= rect.left - 40 &&
                event.clientX <= rect.right + 40;
            if (!inBand) {
                lastX = null;
                return;
            }
            const travel = lastX === null ? 0 : event.clientX - lastX;
            lastX = event.clientX;
            if (!travel) return;
            let pushed = false;
            for (let i = 0; i < bulbs.length; i += 1) {
                const bulbX = rect.left + bulbs[i].offsetLeft;
                const push = swayPush(event.clientX - bulbX, travel);
                if (!push) continue;
                states[i].velocity += push;
                pushed = true;
            }
            if (pushed && !frame) {
                lastFrame = performance.now();
                frame = requestAnimationFrame(tick);
            }
        };

        window.addEventListener('pointermove', onPointerMove, { passive: true });
        return () => {
            window.removeEventListener('pointermove', onPointerMove);
            if (frame) cancelAnimationFrame(frame);
            for (const bulb of bulbs) bulb.style.removeProperty('--festive-bulb-sway');
        };
    }, [variant]);

    const strand = variant === 'strand';
    return (
        <div ref={rootRef} data-festive="garland" data-festive-variant={variant} aria-hidden className={cn(className)}>
            <svg
                data-festive-part="wire"
                viewBox={strand ? '0 0 1000 10' : '0 0 1000 26'}
                preserveAspectRatio="none"
                width="100%"
                height={strand ? 10 : 26}
                focusable="false"
            >
                {/* non-scaling-stroke keeps the wire 1px wide however far the x axis is stretched. */}
                <path d={strand ? STRAND_WIRE_PATH : WIRE_PATH} fill="none" vectorEffect="non-scaling-stroke" />
            </svg>
            {(strand ? STRAND_BULBS : BULBS).map((bulb) => (
                <span key={bulb.x} data-festive-part="bulb" data-tone={bulb.tone} style={bulbStyle(bulb)}>
                    <span data-festive-part="glow" />
                    <svg viewBox="0 0 6 10" width="6" height="10" focusable="false">
                        <rect data-festive-part="socket" x="1.5" y="0" width="3" height="2.8" rx="0.7" />
                        <path
                            data-festive-part="glass"
                            d="M3 2.4C5.3 3.3 5.9 6.1 4.9 8.2C4.4 9.3 3.7 9.9 3 9.9C2.3 9.9 1.6 9.3 1.1 8.2C0.1 6.1 0.7 3.3 3 2.4Z"
                        />
                        <ellipse data-festive-part="shine" cx="2.2" cy="5.2" rx="0.55" ry="1.3" />
                    </svg>
                </span>
            ))}
        </div>
    );
});
