'use client';

import { cn } from '@dimensiondev/utils/cn';
import type { HTMLProps } from 'react';

export function ActivityCellAction({ children, className }: HTMLProps<'div'>) {
    return (
        <div className={cn('flex h-6 max-w-full items-center space-x-1 text-sm font-normal leading-6', className)}>
            {children}
        </div>
    );
}
