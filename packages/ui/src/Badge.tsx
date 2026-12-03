import { teamColorStyle } from '@dimensiondev/ui/teamColorStyle';
import { cn } from '@dimensiondev/utils/cn';
import { type HTMLAttributes, memo } from 'react';

export type BadgeTone = 'neutral' | 'highlight' | 'success' | 'danger' | 'warn';

export type BadgeSize = 'sm' | 'md' | 'circle' | 'new' | 'percent';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    tone?: BadgeTone;
    /** `soft` (default) is a tinted fill with toned text; `solid` is a toned fill with white text. */
    variant?: 'soft' | 'solid';
    /**
     * `md` (default) is 20px with 12px text; `sm` is 14px with 10px text;
     * `circle` is a 15px round icon chip (series up/down); `new` is the tiny HomeTab "New" pill;
     * `percent` is the bracket win-rate cell.
     */
    size?: BadgeSize;
    /** Team / outcome hex fill; overrides tone fills and picks readable text inside. */
    color?: string;
}

const SOFT: Record<BadgeTone, string> = {
    neutral: 'bg-lightBg text-second',
    highlight: 'bg-highlight/10 text-highlight',
    success: 'bg-success/10 text-success',
    danger: 'bg-danger/10 text-danger',
    warn: 'bg-warn/10 text-warn',
};

const SOLID: Record<BadgeTone, string> = {
    neutral: 'bg-secondaryMain text-white',
    highlight: 'bg-highlightSelected text-white dark:bg-lightHighlight dark:text-main',
    success: 'bg-successSolid text-white',
    danger: 'bg-dangerSolid text-white',
    warn: 'bg-warn text-white',
};

const SIZE: Record<BadgeSize, string> = {
    md: 'h-5 px-1.5 text-xs',
    sm: 'text-micro h-[14px] px-1',
    circle: 'size-[15px] justify-center rounded-full p-0',
    new: 'rounded-full px-1 py-0.5 text-[9px] leading-[9px]',
    percent: 'h-6 w-12 justify-center rounded-lg md:h-8 md:w-[66px] md:text-small',
};

/** A small non-interactive label: a status, a category, a leverage or a rank. See /ui/guidelines/badge. */
export const Badge = memo<BadgeProps>(function Badge({
    tone = 'neutral',
    variant = 'soft',
    size = 'md',
    color,
    className,
    style,
    ...rest
}) {
    const colorStyle = color ? teamColorStyle(color) : undefined;

    return (
        <span
            {...rest}
            style={colorStyle ? { ...colorStyle, ...style } : style}
            className={cn(
                'inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-medium leading-none',
                size === 'circle' || size === 'new' || size === 'percent' ? null : 'rounded',
                SIZE[size],
                color ? null : variant === 'soft' ? SOFT[tone] : SOLID[tone],
                className,
            )}
        />
    );
});
