import { cn } from '@dimensiondev/utils/cn';
import type { PropsWithChildren } from 'react';

export interface SkeletonProps {
    className?: string;
    /** Render the placeholder while true, then the children. */
    isLoading?: boolean;
}

/** A pulsing placeholder block on the `skeleton` fill; size and shape come from className. See /ui/guidelines/skeleton. */
export function Skeleton({ className, isLoading = true, children }: PropsWithChildren<SkeletonProps>) {
    if (isLoading) {
        return (
            <div
                aria-hidden
                // Christmas skin hook: a cold frost sweep across the placeholder (FestiveChrome.css).
                data-festive="skeleton"
                className={cn('bg-skeleton animate-pulse rounded motion-reduce:animate-none', className)}
            />
        );
    }
    return children;
}
