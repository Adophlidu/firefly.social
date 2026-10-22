'use client';

import type { IconComponent, IconProps } from '@dimensiondev/icons/createIcon';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { Tooltip, type TooltipProps } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

/** sm 28px box / 16px glyph, md 32 / 20 (default), lg 36 / 24. See /ui/guidelines/icon-button. */
export type IconButtonSize = 'sm' | 'md' | 'lg';

export type IconButtonShape = 'square' | 'circle';

const BOX_CLASS_NAME: Record<IconButtonSize, string> = {
    sm: 'size-7',
    md: 'size-8',
    lg: 'size-9',
};

const GLYPH_CLASS_NAME: Record<IconButtonSize, string> = {
    sm: 'size-4',
    md: 'size-5',
    lg: 'size-6',
};

const SQUARE_RADIUS_CLASS_NAME: Record<IconButtonSize, string> = {
    sm: 'rounded-md',
    md: 'rounded-lg',
    lg: 'rounded-lg',
};

export interface IconButtonProps extends Omit<ClickableButtonProps, 'children' | 'aria-label' | 'loadingSize'> {
    /** A glyph from @dimensiondev/icons; nothing else type-checks. */
    icon: IconComponent;
    /** Tooltip text and accessible name. */
    label: string;
    size?: IconButtonSize;
    /** Rounded square by default; circle for round surfaces such as media overlays. */
    shape?: IconButtonShape;
    /** Props for the glyph, such as a color class or `variant="filled"` for an active state. */
    iconProps?: IconProps;
    /** Rich tooltip content in place of `label`, for example with a shortcut hint. `label` stays the accessible name. */
    tooltip?: ReactNode;
    /** Passed to the tooltip, for example `appendTo` inside a clipping container. */
    tooltipProps?: Partial<TooltipProps>;
}

export const IconButton = memo(function IconButton({
    icon: Icon,
    label,
    size = 'md',
    shape = 'square',
    iconProps,
    tooltip,
    tooltipProps,
    className,
    loading,
    ref,
    ...props
}: IconButtonProps) {
    return (
        <Tooltip content={tooltip ?? label} placement="top" {...tooltipProps}>
            <ClickableButton
                type="button"
                {...props}
                ref={ref}
                aria-label={label}
                loading={loading}
                onlyLoading
                loadingSize={size}
                className={cn(
                    'hover:bg-lightBg active:bg-lightBg focus-visible:ring-highlight/40 inline-flex shrink-0 items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2',
                    BOX_CLASS_NAME[size],
                    shape === 'circle' ? 'rounded-full' : SQUARE_RADIUS_CLASS_NAME[size],
                    className,
                )}
            >
                <Icon {...iconProps} className={cn(GLYPH_CLASS_NAME[size], 'shrink-0', iconProps?.className)} />
            </ClickableButton>
        </Tooltip>
    );
});
