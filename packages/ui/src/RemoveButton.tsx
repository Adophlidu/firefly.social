'use client';

import CloseIcon from '@dimensiondev/assets/close.svg';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { classNames } from '@dimensiondev/utils/classNames';
import type { ReactNode } from 'react';

export interface RemoveButtonProps extends Omit<IconButtonProps, 'tooltip' | 'children'> {
    tooltip?: ReactNode;
    size?: number;
}

export function RemoveButton({ tooltip, size = 24, className, ...props }: RemoveButtonProps) {
    return (
        <IconButton
            {...props}
            size={size}
            tooltip={tooltip}
            aria-label="Remove"
            className={classNames(
                'inline-flex items-center justify-center !rounded-full bg-gray-500 hover:!bg-gray-500 md:group-hover:inline-flex',
                className,
            )}
        >
            <CloseIcon width={size} height={size} className="text-main" />
        </IconButton>
    );
}
