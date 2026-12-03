import { cn } from '@dimensiondev/utils/cn';

// Kept out of ActionButton.tsx: that module is 'use client', so a server component could not call this.

export type ActionButtonVariant =
    | 'primary'
    | 'secondary'
    | 'danger'
    | 'success'
    | 'successSoft'
    | 'dangerSoft'
    | 'soft'
    | 'neutral'
    | 'draw';

export type ActionButtonSize = 'sm' | 'md' | 'lg' | 'buy';

export interface ActionButtonStyle {
    variant?: ActionButtonVariant;
    /**
     * `md` (40px) fills the row for modal and form actions; `lg` (48px) is for bottom sheets and drawers;
     * `sm` is an inline 32px button for profile/status rows; `buy` is a 36px bold prediction buy chip.
     * See /ui/guidelines/button.
     */
    size?: ActionButtonSize;
    /**
     * When set with a solid variant, the button fills with this team / outcome colour.
     * With `variant="soft"`, the fill is a tint of this colour. Readable text is applied by ActionButton.
     */
    color?: string;
}

/** True when ActionButton should apply a teamColorStyle / teamColorSoftStyle from `color`. */
export function actionButtonUsesTeamColor(variant: ActionButtonVariant = 'primary', color?: string): boolean {
    if (!color) return false;
    return (
        variant === 'soft' ||
        variant === 'primary' ||
        variant === 'secondary' ||
        variant === 'danger' ||
        variant === 'success'
    );
}

/** The ActionButton classes, for an element that must look like one without being a button, such as a link. */
export function actionButtonClassName({
    variant = 'primary',
    size = 'md',
    color,
    className,
}: ActionButtonStyle & { className?: string } = {}) {
    const useTone = !actionButtonUsesTeamColor(variant, color);

    return cn(
        'flex w-full flex-1 items-center justify-center gap-1 rounded-full px-4 font-bold',
        {
            'text-medium h-10': size === 'md',
            'h-12 text-base': size === 'lg',
            // PredictionMarketBuyButtons small: h-9 rounded-lg px-3 text-sm font-bold (pre-#12653).
            'h-9 min-w-0 flex-1 shrink-0 truncate rounded-lg px-3 text-sm font-bold': size === 'buy',
        },
        useTone
            ? {
                  'bg-main text-primaryBottom': variant === 'primary',
                  'border-main text-fourMain border border-opacity-40': variant === 'secondary',
                  'bg-dangerSolid text-white': variant === 'danger',
                  'bg-successSolid text-white': variant === 'success',
                  'bg-success/20 text-success': variant === 'successSoft',
                  'bg-danger/20 text-danger': variant === 'dangerSoft',
                  // Draw / neutral chips: light bg03, dark bg02 (old sport buy softColor / drawStyle).
                  'bg-bg03 text-lightMain dark:bg-bg02': variant === 'neutral' || variant === 'draw',
              }
            : undefined,
        {
            'text-medium h-8 w-auto min-w-[112px] flex-none whitespace-nowrap rounded-lg px-5 font-semibold leading-normal':
                size === 'sm',
        },
        className,
    );
}
