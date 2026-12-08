import { cn } from '@dimensiondev/utils/cn';
import { memo, useId } from 'react';

/**
 * One soft drift per letter of the Firefly wordmark (@dimensiondev/assets/firefly.svg), drawn in
 * the wordmark's own coordinates: y = 0 is the letters' top edge, the snow rises up to 3.4px
 * above it and overlaps the letters by 0.7px so it sits on them rather than floating. Each drift
 * leans a little differently and four of them drip over a letter edge, so the row never looks
 * stamped. The Y's two arms get separate drifts; the gap between them stays open.
 */
const SNOW_PATH =
    'M-0.02 0.7C-0.32 -1.71 2.91 -3.1 6.22 -3.1C10.36 -3.1 15.02 -1.55 14.67 0.7L13.15 0.7C13.2 2.3 12 2.4 12.05 0.7Z' +
    'M15.7 0.7C15.4 -1.32 17.14 -2.4 19.19 -2.4C20.84 -2.4 22.47 -1.2 22.12 0.7Z' +
    'M23.15 0.7C22.85 -1.87 26.38 -3.4 29.47 -3.4C34.11 -3.4 39.85 -1.7 39.5 0.7L25.15 0.7C25.2 2.3 24 2.4 24.05 0.7Z' +
    'M40.53 0.7C40.23 -1.43 42.77 -2.6 46.94 -2.6C49.92 -2.6 51.71 -1.3 51.36 0.7Z' +
    'M52.39 0.7C52.09 -1.76 55.32 -3.2 59.05 -3.2C63.19 -3.2 67.44 -1.6 67.09 0.7L65.45 0.7C65.5 2.3 64.3 2.4 64.35 0.7Z' +
    'M68.12 0.7C67.82 -1.21 69.61 -2.2 71.47 -2.2C73.2 -2.2 75.16 -1.1 74.81 0.7Z' +
    'M76.39 0.7C76.09 -1.43 77.98 -2.6 79.38 -2.6C81.28 -2.6 83.99 -1.3 83.64 0.7L78.45 0.7C78.5 2.3 77.3 2.4 77.35 0.7Z' +
    'M85.77 0.7C85.47 -1.54 87.36 -2.8 89.9 -2.8C91.81 -2.8 93.37 -1.4 93.02 0.7Z';

export interface FestiveLogoSnowProps {
    /**
     * `sidebar` (default): offset for the desktop sidebar logo, where the wordmark sits beside the
     * flame. `wordmark`: laid directly over a wordmark whose box is the positioned parent (the
     * mobile header).
     */
    placement?: 'sidebar' | 'wordmark';
    className?: string;
}

/**
 * Snow settled on the sidebar wordmark while the Christmas skin is on. The caller positions it
 * over the 93x16 wordmark (FestiveChrome.css, `[data-festive='logo-snow']`); colours come from
 * the skin palette, so it reads as white snow with a cold underside on the dark theme and as a
 * frost-outlined drift on the light one, where pure white would vanish into the page.
 */
export const FestiveLogoSnow = memo(function FestiveLogoSnow({
    placement = 'sidebar',
    className,
}: FestiveLogoSnowProps) {
    // Unique per instance (gradient ids are document-global), reduced to characters that are safe
    // inside url(#...) whatever punctuation React's useId format uses.
    const gradientId = `festive-logo-snow-${useId().replace(/[^\w-]/g, '')}`;

    return (
        <svg
            data-festive="logo-snow"
            data-festive-placement={placement}
            aria-hidden
            focusable="false"
            viewBox="-0.5 -4 94 6.6"
            width="94"
            height="6.6"
            className={cn(className)}
        >
            <defs>
                <linearGradient id={gradientId} x1="0" y1="-3.4" x2="0" y2="2.4" gradientUnits="userSpaceOnUse">
                    <stop offset="0" data-festive-part="snow-top" />
                    <stop offset="0.55" data-festive-part="snow-mid" />
                    <stop offset="1" data-festive-part="snow-under" />
                </linearGradient>
            </defs>
            {/* A copy nudged down draws the cold contact shadow under each drift. */}
            <path data-festive-part="snow-shadow" d={SNOW_PATH} transform="translate(0 0.55)" />
            <path data-festive-part="snow-body" d={SNOW_PATH} fill={`url(#${gradientId})`} />
        </svg>
    );
});
