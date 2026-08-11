'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { type HTMLProps, memo } from 'react';

export interface LoadingProps extends HTMLProps<HTMLDivElement> {
    minHeight?: number | string;
}

export const Loading = memo(function Loading({ className, minHeight = 500 }: LoadingProps) {
    return (
        <div
            className={classNames('text-main flex items-center justify-center', className)}
            style={{
                minHeight,
            }}
            data-page-loading
            role="status"
            aria-label="Loading"
        >
            <LoadingIcon />
        </div>
    );
});
