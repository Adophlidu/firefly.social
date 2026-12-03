import { cn } from '@dimensiondev/utils/cn';
import { type HTMLAttributes, memo } from 'react';

export type BadgeTone = 'neutral' | 'highlight' | 'success' | 'danger' | 'warn';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    tone?: BadgeTone;
    /** `soft` (default) is a tinted fill with toned text; `solid` is a toned fill with white text. */
    variant?: 'soft' | 'solid';
    /** `md` (default) is 20px with 12px text; `sm` is 14px with 10px text, for a rank next to a title. */
    size?: 'sm' | 'md';
}

const SOFT: Record<BadgeTone, string> = {
    neutral: 'bg-lightBg text-second',
    highlight: 'bg-highlight/10 text-highlight',
    success: 'bg-success/10 text-success',
    danger: 'bg-danger/10 text-danger',
    warn: 'bg-warn/10 text-[#875600] dark:text-warn',
};

const SOLID: Record<BadgeTone, string> = {
    neutral: 'bg-secondaryMain text-white',
    highlight: 'bg-highlightSelected text-white dark:bg-lightHighlight dark:text-main',
    success: 'bg-successSolid text-white',
    danger: 'bg-dangerSolid text-white',
    warn: 'bg-warn text-white',
};

/** A small non-interactive label: a status, a category, a leverage or a rank. See /ui/guidelines/badge. */
export const Badge = memo<BadgeProps>(function Badge({
    tone = 'neutral',
    variant = 'soft',
    size = 'md',
    className,
    ...rest
}) {
    return (
        <span
            {...rest}
            className={cn(
                'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded font-medium leading-none',
                size === 'md' ? 'h-5 px-1.5 text-xs' : 'text-micro h-[14px] px-1',
                variant === 'soft' ? SOFT[tone] : SOLID[tone],
                className,
            )}
        />
    );
});
