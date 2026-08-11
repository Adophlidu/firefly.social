'use client';

import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo, type ReactNode } from 'react';

export interface IconButtonProps extends ClickableButtonProps {
    tooltip?: ReactNode;
    size?: number;
    children?: ReactNode;
}

export const IconButton = memo(function IconButton({ size = 24, tooltip, children, ref, ...props }: IconButtonProps) {
    const Button = (
        <ClickableButton
            role="button"
            {...props}
            className={classNames('hover:bg-lightBg rounded p-1', props.className)}
        >
            {children}
        </ClickableButton>
    );
    return (
        <Tooltip content={tooltip} placement="top">
            {Button}
        </Tooltip>
    );
});
