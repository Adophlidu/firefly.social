'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

interface Props {
    isActive?: boolean;
    className?: string;
    children: ReactNode;
}

export const secondaryChipClassName = (isActive: boolean) =>
    cn(
        'focus-visible:ring-highlight flex shrink-0 items-center gap-1 rounded-[20px] px-3 py-2 text-base font-semibold leading-6 transition-colors focus:outline-none focus-visible:ring-2',
        isActive ? 'border-secondaryLine bg-bg text-main border' : 'border-secondaryLine text-main hover:bg-bg border',
    );

export const PredictionCategorySecondaryChip = memo<Props>(function PredictionCategorySecondaryChip({
    isActive = false,
    className,
    children,
}) {
    return <span className={cn(secondaryChipClassName(isActive), className)}>{children}</span>;
});
