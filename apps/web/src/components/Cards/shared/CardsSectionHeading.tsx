'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

interface CardsSectionHeadingProps {
    children: ReactNode;
    action?: ReactNode;
    /** Id for `aria-labelledby` on the section. */
    id?: string;
    className?: string;
}

export const CardsSectionHeading = memo(function CardsSectionHeading({
    children,
    action,
    id,
    className,
}: CardsSectionHeadingProps) {
    return (
        <div className={cn('flex min-h-[26px] items-center justify-between gap-3', className)}>
            <h2 id={id} className="min-w-0 truncate text-lg font-bold leading-[26px] text-main">
                {children}
            </h2>
            {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
        </div>
    );
});
