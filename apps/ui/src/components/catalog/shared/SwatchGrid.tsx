import { classNames } from '@dimensiondev/utils/classNames';
import type { ReactNode } from 'react';

interface SwatchGridProps {
    children: ReactNode;
    /** Minimum column width before the grid reflows to fewer columns. */
    minColumnWidth?: string;
    className?: string;
}

/**
 * Lays icon/avatar `Swatch` items out on an aligned grid instead of a ragged
 * `flex-wrap` row, so rows and columns line up like a table. Borderless by
 * default — pass `divide-*` / `border-*` via `className` if rules are wanted.
 */
export function SwatchGrid({ children, minColumnWidth = '8rem', className }: SwatchGridProps) {
    return (
        <div
            className={classNames('grid w-full gap-x-6 gap-y-8', className)}
            style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${minColumnWidth}, 1fr))` }}
        >
            {children}
        </div>
    );
}
