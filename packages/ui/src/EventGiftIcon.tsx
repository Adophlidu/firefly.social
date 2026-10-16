import '#/EventGiftIcon.css';

import { classNames } from '@dimensiondev/utils/classNames';
import { memo } from 'react';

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
 * Gift that bursts open — the "Exclusive Events" sidebar glyph. The box and bow are the
 * @dimensiondev/icons `gift` outline (24 grid, 1.75 stroke); sparks and confetti are pixel
 * marks that only show while the burst plays. The burst is pure CSS transforms and honours
 * `prefers-reduced-motion`. The sidebar drives `playing` from row hover; used on its own it
 * self-triggers on hover.
 */
export const EventGiftIcon = memo(function EventGiftIcon({ size = 20, className, playing }: EventGiftIconProps) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            className={classNames(
                'event-gift-icon',
                { 'egi-hover': playing === undefined, 'egi-playing': !!playing },
                className,
            )}
        >
            <g className="egi-sparks">
                <path d="M12 2.25V0.25M8.25 2.75L7 1.25M15.75 2.75L17 1.25M5.75 4.5L4 3.75M18.25 4.5L20 3.75" />
            </g>
            <g className="egi-box">
                <path d="M5.49508 20.125H19.375V8.625H4.625V19.252M12 11V17.75" />
            </g>
            <g className="egi-confetti egi-confetti-1">
                <rect x="6.425" y="4.025" width="1.75" height="1.75" transform="rotate(20 7.3 4.9)" />
            </g>
            <g className="egi-confetti egi-confetti-2">
                <rect x="14.725" y="4.325" width="1.75" height="1.75" />
            </g>
            <g className="egi-confetti egi-confetti-3">
                <path d="M11 4.5L12 3.5L13 4.5" />
            </g>
            <g className="egi-lid">
                <path d="M12 8.625H9.375C7.92525 8.625 6.75 7.44975 6.75 6C6.75 4.55025 7.92525 3.375 9.375 3.375C10.8247 3.375 12 4.55025 12 6M12 8.625V6M12 8.625H14.625C16.0747 8.625 17.25 7.44975 17.25 6C17.25 4.55025 16.0747 3.375 14.625 3.375C13.1753 3.375 12 4.55025 12 6" />
            </g>
        </svg>
    );
});
