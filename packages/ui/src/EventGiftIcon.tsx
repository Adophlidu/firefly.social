import '#/EventGiftIcon.css';

import { classNames } from '@dimensiondev/utils/classNames';
import { memo } from 'react';

/**
 * The artwork is drawn on a 0 0 20 20 grid but its bounding box sits ~0.7 above
 * the centre and leaves wide side margins. This tighter, art-centred window
 * pulls the glyph out to the edges and centres it in the rendered box.
 */
const VIEW_BOX = '0.6 -0.1 18.8 18.8';

/**
 * Optically lighter than the icon set's nominal 1.5 — this glyph packs far more
 * near-parallel strokes into the box than a sparse icon like `home`, so 1.5
 * reads noticeably heavier next to its siblings. Scaled for VIEW_BOX so it still
 * renders at ~1.3 CSS px at the sidebar's 20px size.
 */
const STROKE_WIDTH = 1.22;

interface EventGiftIconProps {
    size?: number;
    className?: string;
    /**
     * Force the open/burst animation. When omitted, the icon plays it on its
     * own hover (pointer devices only); `false` keeps it static.
     */
    playing?: boolean;
}

/**
 * Line-art gift that bursts open — the "Exclusive Events" sidebar glyph.
 * Drawn to the Heroicons `gift` construction on a 0 0 20 20 grid, currentColor,
 * so it sits with the rest of the icon set (see VIEW_BOX / STROKE_WIDTH for the
 * framing tweaks). The burst is pure CSS transforms and honours
 * `prefers-reduced-motion`. The sidebar drives `playing` from row hover; used on
 * its own it self-triggers on hover.
 */
export const EventGiftIcon = memo(function EventGiftIcon({ size = 20, className, playing }: EventGiftIconProps) {
    return (
        <svg
            width={size}
            height={size}
            viewBox={VIEW_BOX}
            fill="none"
            stroke="currentColor"
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={classNames(
                'event-gift-icon',
                { 'egi-hover': playing === undefined, 'egi-playing': !!playing },
                className,
            )}
        >
            <g className="egi-sparks">
                <path d="M10 4V1.6" />
                <path d="M7.4 4.7 5.8 2.9" />
                <path d="M12.6 4.7 14.2 2.9" />
                <path d="M6.1 6 4.1 5.1" />
                <path d="M13.9 6 15.9 5.1" />
            </g>
            <g className="egi-box">
                <path d="M4.75 9.25v5.5a2 2 0 0 0 2 2h6.5a2 2 0 0 0 2-2V9.25" />
                <path d="M10 9.25v7.25" />
            </g>
            <g className="egi-confetti egi-confetti-1">
                <rect x="6.1" y="4.2" width="1.5" height="1.5" rx="0.3" transform="rotate(20 6.85 4.95)" />
            </g>
            <g className="egi-confetti egi-confetti-2">
                <circle cx="13" cy="4.3" r="0.85" />
            </g>
            <g className="egi-confetti egi-confetti-3">
                <path d="M9.2 3.8 10 3 10.8 3.8" />
            </g>
            <g className="egi-lid">
                <rect x="2.75" y="6.25" width="14.5" height="3" rx="1" />
                <path d="M10 6.25v3" />
                <path d="M10 4.05A2.2 2.2 0 1 0 7.8 6.25H10m0-2.2V6.25m0-2.2A2.2 2.2 0 1 1 12.2 6.25H10" />
            </g>
        </svg>
    );
});
