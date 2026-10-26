import { cn } from '@dimensiondev/utils/cn';
import { formatDmUnreadCount } from '@dimensiondev/utils/formatDmUnreadCount';
import { type HTMLAttributes, memo } from 'react';

export interface CountBadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
    /** Renders nothing at 0; past 99 it shows `99+` so the badge keeps its width. */
    count: number;
}

/** An unread count: a brand-colored circle that grows into a pill for two or more digits. See /ui/guidelines/badge. */
export const CountBadge = memo<CountBadgeProps>(function CountBadge({ count, className, ...rest }) {
    if (!count) return null;
    return (
        <span
            {...rest}
            className={cn(
                'bg-fireflyBrand text-caption inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full px-1 font-bold leading-none text-white',
                className,
            )}
        >
            {formatDmUnreadCount(count)}
        </span>
    );
});
