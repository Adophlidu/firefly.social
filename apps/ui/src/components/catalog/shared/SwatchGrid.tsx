import { classNames } from '@dimensiondev/utils/classNames';
import type { ReactNode } from 'react';

interface SwatchGridProps {
    children: ReactNode;
    /** Icons per row. */
    columns?: number;
    className?: string;
}

/**
 * Lays icon/avatar `Swatch` items out on an aligned grid instead of a ragged
 * `flex-wrap` row, so rows and columns line up like a table. Borderless by
 * default — pass `divide-*` / `border-*` via `className` if rules are wanted.
 *
 * Each cell is centered both axes, and its `Swatch` glyph and label are
 * centered too; labels stay on one line.
 */
export function SwatchGrid({ children, columns = 5, className }: SwatchGridProps) {
    return (
        <div
            className={classNames(
                'grid w-full place-items-center gap-x-6 gap-y-8 text-center',
                '[&>*>*:first-child]:justify-center [&>*>span]:whitespace-nowrap [&>*]:!items-center',
                className,
            )}
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
            {children}
        </div>
    );
}
