'use client';

import { actionButtonClassName, type ActionButtonStyle } from '@dimensiondev/ui/actionButtonClassName';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { memo } from 'react';

export interface ActionButtonProps extends ClickableButtonProps, ActionButtonStyle {}

export const ActionButton = memo<ActionButtonProps>(function ActionButton({
    children,
    variant = 'primary',
    size = 'md',
    ref,
    ...props
}) {
    return (
        <ClickableButton
            {...props}
            ref={ref}
            className={actionButtonClassName({ variant, size, className: props.className })}
        >
            {children}
        </ClickableButton>
    );
});
