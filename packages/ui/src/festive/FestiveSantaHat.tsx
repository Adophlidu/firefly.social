import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { toPixelRuns } from '#/festive/festivePixels.js';

/**
 * The hat, drawn on the flame's own pixel grid (@dimensiondev/assets/miniLogo.svg is 12x16 cells
 * of 2.536x2.5px), so its pixels line up with the logo's. Leaning right, the tip flops over to a
 * pom-pom; the brim covers the flame's top two rows of tips and rests just above its eyes.
 *   h  red, lit side      R  red       r  red, shaded side
 *   W  fur                w  fur, shaded underside
 *   P  pom-pom            p  pom-pom, shaded
 */
const HAT = [
    '.....hRRr....', //
    '....hRRRRrr..',
    '...hRRRRRrrr.',
    '..hRRRRRRr.Pp',
    '..hRRRRRRr.pp',
    '.WWWWWWWWWW..',
    'wwwwwwwwwww..',
] as const;

const COLUMNS = HAT[0].length;
const ROWS = HAT.length;
const CELL_WIDTH = 2.53623;
const CELL_HEIGHT = 2.5;

const INKS: Record<string, string> = {
    h: 'var(--festive-hat-lit)',
    R: 'var(--festive-hat-red)',
    r: 'var(--festive-hat-shade)',
    W: 'var(--festive-hat-fur)',
    w: 'var(--festive-hat-fur-shade)',
    P: 'var(--festive-hat-fur)',
    p: 'var(--festive-hat-fur-shade)',
};

const RUNS = toPixelRuns(HAT);

export interface FestiveSantaHatProps {
    className?: string;
}

/**
 * A pixel-art Santa hat worn by the 31x40 Firefly flame while the Christmas skin is on. The
 * caller mounts it inside the logo's positioned box, next to the flame, which sits at that box's
 * top-left corner (FestiveSantaHat.css, `[data-festive='santa-hat']`, places it). Decorative:
 * aria-hidden, no pointer events.
 */
export const FestiveSantaHat = memo(function FestiveSantaHat({ className }: FestiveSantaHatProps) {
    return (
        <svg
            data-festive="santa-hat"
            aria-hidden
            focusable="false"
            viewBox={`0 0 ${COLUMNS} ${ROWS}`}
            width={COLUMNS * CELL_WIDTH}
            height={ROWS * CELL_HEIGHT}
            preserveAspectRatio="none"
            shapeRendering="crispEdges"
            className={cn(className)}
        >
            {RUNS.map((run) => (
                <rect key={`${run.x}-${run.y}`} x={run.x} y={run.y} width={run.width} height={1} fill={INKS[run.ink]} />
            ))}
        </svg>
    );
});
