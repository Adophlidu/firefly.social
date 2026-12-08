'use client';

import { memo } from 'react';
import { createPortal } from 'react-dom';

import { useReducedMotion } from '#/festive/FestiveSnowfall.js';

/** Left edge of each reindeer in the drawing, lead (Rudolph) last; `y` staggers the gallop. */
const REINDEER = [
    { x: 46, y: 9 },
    { x: 70, y: 6.5 },
    { x: 94, y: 8 },
    { x: 118, y: 5 },
] as const;

/** One galloping reindeer facing right, in a 24 x 18 box: body, neck and head, antlers, legs. */
function Reindeer({ x, y }: { x: number; y: number }) {
    return (
        <g transform={`translate(${x} ${y})`}>
            <ellipse cx="10" cy="10" rx="7" ry="3.1" />
            <path d="M14.6 8.6L18.4 4.4L21.8 4.1L22.6 5.3L19.8 6.4L16.8 10.8Z" />
            <path d="M3.4 9.2L1.2 7.6L3.8 8.4Z" />
            <g fill="none" stroke="currentColor" strokeLinecap="round">
                <path strokeWidth="0.75" d="M18.6 4.5L17.5 1.2M17.9 2.5L16 2M19.5 4.2L20.6 1.1M20.2 2.2L21.8 1.6" />
                <path strokeWidth="1.1" d="M15 11.4L19.6 13.2M14.4 12.1L18.2 15.6M5.4 11.6L0.8 12.6M6 12.3L2.4 15.6" />
            </g>
        </g>
    );
}

/**
 * Santa's sleigh and four reindeer crossing the aurora band once every three and a half minutes
 * (the first pass 20 s after it mounts), as a faint moon-lit silhouette with a gold sparkle trail.
 * Pure CSS motion (FestiveDecor.css, transform and opacity only). The caller mounts it only on
 * the dark theme and on routes with the full atmosphere; it renders nothing under
 * prefers-reduced-motion. Mounted on <body>, z 19 like the aurora: under the front snow (z 20),
 * the docks and the modals (z 30+). Decorative: aria-hidden, no pointer events.
 */
export const FestiveSleigh = memo(function FestiveSleigh() {
    const reducedMotion = useReducedMotion();
    if (reducedMotion) return null;

    return createPortal(
        <div className="festive-sleigh" aria-hidden>
            <div className="festive-sleigh__flight">
                <div className="festive-sleigh__arc">
                    <span className="festive-sleigh__trail" />
                    <svg
                        className="festive-sleigh__team"
                        viewBox="0 0 146 40"
                        width="146"
                        height="40"
                        focusable="false"
                    >
                        {/* Reins from the sleigh's dash to the lead pair. */}
                        <path
                            className="festive-sleigh__reins"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="0.6"
                            d="M36 18Q60 22 70 17.5Q84 14 96 17Q110 19 124 13"
                        />
                        {/* Sleigh: the curled back, the body, the runner and its struts. */}
                        <path d="M2.4 13.4C2.2 11.4 4.4 10.4 6.2 11.6L8.6 22H4Z" />
                        <path d="M4 22H30C33 22 34.8 19 35.8 15.2H38C37.6 21 34 27 28 27H8C5 27 3.6 25 4 22Z" />
                        <path
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.2"
                            strokeLinecap="round"
                            d="M1.6 31.6H30C34 31.6 36.2 29.6 37 27.2M10 27L9.2 31.6M24.6 27L25.4 31.6"
                        />
                        {/* The sack, Santa and his hat with its bobble trailing behind. */}
                        <circle cx="9" cy="15.4" r="5.2" />
                        <ellipse cx="18" cy="17" rx="5.6" ry="5.4" />
                        <circle cx="20.2" cy="10" r="2.7" />
                        <path d="M17.6 8.6C18.6 6.2 20.8 5.6 22.6 6.6L23.6 8.8Z" />
                        <circle cx="16.6" cy="7.4" r="1.1" />
                        {REINDEER.map((reindeer) => (
                            <Reindeer key={reindeer.x} x={reindeer.x} y={reindeer.y} />
                        ))}
                        {/* Rudolph's nose: the one warm point in the silhouette. */}
                        <circle className="festive-sleigh__nose" cx="140.7" cy="9.3" r="1.1" />
                    </svg>
                </div>
            </div>
        </div>,
        document.body,
    );
});
