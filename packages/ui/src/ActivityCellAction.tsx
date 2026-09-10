'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import type { HTMLProps } from 'react';

export function ActivityCellAction({ children, className }: HTMLProps<'div'>) {
    return (
        <div
            className={classNames(
                'flex h-6 max-w-full items-center space-x-1 text-sm leading-6 font-normal',
                className,
            )}
        >
            {children}
        </div>
    );
}
