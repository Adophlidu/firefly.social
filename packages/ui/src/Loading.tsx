'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { type HTMLProps, memo } from 'react';

export interface LoadingProps extends HTMLProps<HTMLDivElement> {
    minHeight?: number | string;
}

export const Loading = memo(function Loading({ className, minHeight = 500, 'aria-label': ariaLabel }: LoadingProps) {
    return (
        <div
            className={cn('text-main flex items-center justify-center', className)}
            style={{
                minHeight,
            }}
            data-page-loading
            role="status"
            aria-label={ariaLabel ?? t`Loading`}
        >
            <LoadingIcon />
        </div>
    );
});
