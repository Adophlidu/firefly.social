'use client';

import {
    actionButtonClassName,
    type ActionButtonStyle,
    actionButtonUsesTeamColor,
} from '@dimensiondev/ui/actionButtonClassName';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { teamColorSoftStyle, teamColorStyle } from '@dimensiondev/ui/teamColorStyle';
import { memo } from 'react';

export interface ActionButtonProps extends ClickableButtonProps, ActionButtonStyle {}

export const ActionButton = memo<ActionButtonProps>(function ActionButton({
    children,
    variant = 'primary',
    size = 'md',
    color,
    style,
    ref,
    ...props
}) {
    const colorStyle = actionButtonUsesTeamColor(variant, color)
        ? variant === 'soft'
            ? teamColorSoftStyle(color)
            : teamColorStyle(color)
        : undefined;

    return (
        <ClickableButton
            {...props}
            ref={ref}
            style={colorStyle ? { ...colorStyle, ...style } : style}
            className={actionButtonClassName({ variant, size, color, className: props.className })}
        >
            {children}
        </ClickableButton>
    );
});
