'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

interface CardsEmptyStateProps {
    title: ReactNode;
    description?: ReactNode;
    /** Optional call to action below the text (e.g. a login button). */
    action?: ReactNode;
    className?: string;
}

export const CardsEmptyState = memo(function CardsEmptyState({
    title,
    description,
    action,
    className,
}: CardsEmptyStateProps) {
    return (
        <div
            className={cn(
                'flex flex-col items-center justify-center gap-2 rounded-2xl bg-primaryBottom px-4 py-10 text-center',
                className,
            )}
        >
            <p className="text-sm font-semibold leading-5 text-main">{title}</p>
            {description ? <p className="max-w-[360px] text-xs leading-4 text-third">{description}</p> : null}
            {action ? <div className="mt-2">{action}</div> : null}
        </div>
    );
});
