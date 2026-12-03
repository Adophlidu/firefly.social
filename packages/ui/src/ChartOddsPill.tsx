import { teamColorStyle } from '@dimensiondev/ui/teamColorStyle';
import { cn } from '@dimensiondev/utils/cn';
import { type HTMLAttributes, memo } from 'react';

export interface ChartOddsPillProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'children'> {
    /** Outcome / team name (truncated). */
    name: string;
    /** Odds / percent line under the name. */
    odds: string;
    /** Team / outcome hex fill; readable text is computed inside. */
    color?: string;
}

/**
 * Stacked name + odds pill used on the sports price chart (SideOddsLabel).
 * min-h 48px, max-w 6.5rem; colour contrast lives here.
 */
export const ChartOddsPill = memo(function ChartOddsPill({
    name,
    odds,
    color,
    className,
    style,
    ...rest
}: ChartOddsPillProps) {
    const colorStyle = teamColorStyle(color);

    return (
        <div
            {...rest}
            style={{ ...colorStyle, ...style }}
            className={cn('flex min-h-12 max-w-[6.5rem] flex-col rounded-lg px-2 py-0.5', className)}
        >
            <span className="max-w-[6.5rem] truncate text-xs font-medium leading-4">{name}</span>
            <span className="whitespace-nowrap text-lg font-semibold leading-7">{odds}</span>
        </div>
    );
});
