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

    // Christmas skin hook: a frost sheen on hover (FestiveChrome.css). Only the plain primary
    // buttons; team-coloured, buy, sport and outcome buttons are trading controls and stay calm.
    const festive =
        variant === 'primary' && !colorStyle && (size === 'sm' || size === 'md' || size === 'lg' || size === 'modal');

    return (
        <ClickableButton
            {...props}
            data-festive={festive ? 'primary' : undefined}
            ref={ref}
            style={colorStyle ? { ...colorStyle, ...style } : style}
            className={actionButtonClassName({ variant, size, color, className: props.className })}
        >
            {children}
        </ClickableButton>
    );
});
