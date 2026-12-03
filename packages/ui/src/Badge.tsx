import { teamColorStyle } from '@dimensiondev/ui/teamColorStyle';
import { type HTMLAttributes, memo, type Ref } from 'react';

import { cva } from '#/cva.js';

export type BadgeTone = 'neutral' | 'highlight' | 'success' | 'danger' | 'warn';

export type BadgeSize = 'sm' | 'md' | 'circle' | 'new' | 'percent' | 'label';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    tone?: BadgeTone;
    /** `soft` (default) is a tinted fill with toned text; `solid` is a toned fill with white text. */
    variant?: 'soft' | 'solid';
    /**
     * Size variants match pre-#12653 call-site dimensions (colours live on tone/color):
     * `md` h-5 text-xs; `sm` 14px micro; `circle` 15px; `new` HomeTab pill (px-1 py-0.5 text-[9px]);
     * `percent` bracket win-rate; `label` PredictionMarketMeta NEW (h-4 text-xs font-bold leading-[14px]).
     */
    size?: BadgeSize;
    /** Team / outcome hex fill; overrides tone fills and picks readable text inside. */
    color?: string;
    ref?: Ref<HTMLSpanElement>;
}

const SOFT: Record<BadgeTone, string> = {
    neutral: 'bg-lightBg text-second',
    highlight: 'bg-highlight/10 text-highlight',
    success: 'bg-success/10 text-success',
    danger: 'bg-danger/10 text-danger',
    // Cream warn-soft: PredictionMarketMeta NEW (pre-#12653 #ffedce / #875600).
    warn: 'bg-[#ffedce] text-[#875600] dark:bg-warn/10 dark:text-warn',
};

const SOLID: Record<BadgeTone, string> = {
    neutral: 'bg-secondaryMain text-white',
    highlight: 'bg-highlightSelected text-white dark:bg-lightHighlight dark:text-main',
    success: 'bg-successSolid text-white',
    danger: 'bg-dangerSolid text-white',
    warn: 'bg-warn text-white',
};

/** Exact pre-#12653 size class sets. */
const SIZE: Record<BadgeSize, string> = {
    md: 'h-5 px-1.5 text-xs',
    sm: 'text-micro h-[14px] px-1',
    circle: 'size-[15px] justify-center rounded-full p-0',
    // HomeTab "New": rounded-full px-1 py-0.5 text-[9px] leading-[9px] (no forced font-medium).
    new: 'rounded-full px-1 py-0.5 text-[9px] leading-[9px]',
    // Bracket PercentBadge className + text-xs from the old Badge md base.
    percent: 'h-6 w-12 justify-center rounded-lg text-xs md:h-8 md:w-[66px] md:text-small',
    // PredictionMarketMeta NEW: h-4 px-1.5 text-xs font-bold leading-[14px].
    label: 'h-4 px-1.5 text-xs font-bold leading-[14px]',
};

const badgeClassName = cva('inline-flex shrink-0 items-center gap-1 whitespace-nowrap', {
    variants: {
        font: {
            medium: 'font-medium leading-none',
        },
        rounded: {
            default: 'rounded',
        },
        size: SIZE,
        variant: {
            soft: '',
            solid: '',
        },
        tone: {
            neutral: '',
            highlight: '',
            success: '',
            danger: '',
            warn: '',
        },
    },
    defaultVariants: {
        font: 'medium',
        rounded: 'default',
        size: 'md',
        variant: 'soft',
        tone: 'neutral',
    },
    compoundVariants: [
        ...(Object.keys(SOFT) as BadgeTone[]).map((tone) => ({
            variant: 'soft' as const,
            tone,
            class: SOFT[tone],
        })),
        ...(Object.keys(SOLID) as BadgeTone[]).map((tone) => ({
            variant: 'solid' as const,
            tone,
            class: SOLID[tone],
        })),
    ],
});

/** A small non-interactive label: a status, a category, a leverage or a rank. See /ui/guidelines/badge. */
export const Badge = memo(function Badge({
    tone = 'neutral',
    variant = 'soft',
    size = 'md',
    color,
    className,
    style,
    ref,
    ...rest
}: BadgeProps) {
    const colorStyle = color ? teamColorStyle(color) : undefined;
    const skipFontMedium = size === 'new' || size === 'label';
    const skipRounded = size === 'circle' || size === 'new' || size === 'percent';

    return (
        <span
            {...rest}
            ref={ref}
            style={colorStyle ? { ...colorStyle, ...style } : style}
            className={badgeClassName({
                size,
                font: skipFontMedium ? null : 'medium',
                rounded: skipRounded ? null : 'default',
                // A team colour replaces the tone fills; `null` skips those compound classes.
                variant: color ? null : variant,
                tone: color ? null : tone,
                className,
            })}
        />
    );
});
