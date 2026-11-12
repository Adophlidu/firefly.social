import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { Skeleton } from '#/Skeleton.js';

export interface FeedSkeletonProps {
    /** Placeholder rows; enough to fill a phone screen by default. */
    rows?: number;
    className?: string;
}

const BODY_WIDTHS = ['w-full', 'w-11/12', 'w-2/3'];

/**
 * The first load of a feed: rows shaped like a post (avatar, name and handle, three lines of text,
 * the action row) on the skeleton fill. A feed's layout is known, so it is a skeleton rather than
 * a spinner (/ui/guidelines/loading).
 */
export const FeedSkeleton = memo(function FeedSkeleton({ rows = 4, className }: FeedSkeletonProps) {
    return (
        <div role="status" aria-busy="true" className={cn('flex w-full flex-col', className)}>
            {Array.from({ length: rows }, (_, row) => (
                <div key={row} className="border-line flex gap-3 border-b px-4 py-3">
                    <Skeleton className="size-10 shrink-0 rounded-full" />
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <div className="flex items-center gap-2">
                            <Skeleton className="h-4 w-28" />
                            <Skeleton className="h-3 w-16" />
                        </div>
                        {BODY_WIDTHS.map((width) => (
                            <Skeleton key={width} className={cn('h-3.5', width)} />
                        ))}
                        <div className="mt-1 flex justify-between">
                            {Array.from({ length: 6 }, (_, action) => (
                                <Skeleton key={action} className="size-5 rounded-full" />
                            ))}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
});
