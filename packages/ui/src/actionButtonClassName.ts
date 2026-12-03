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

export type ActionButtonSize =
    | 'sm'
    | 'md'
    | 'lg'
    | 'buy'
    | 'buyLg'
    | 'sport'
    | 'sportChip'
    | 'compact'
    | 'pill'
    | 'nav'
    | 'outcome';

export interface ActionButtonStyle {
    variant?: ActionButtonVariant;
    /**
     * Size variants match pre-#12653 call-site classes (colours live on variant/color):
     * `md` (40px) modals/forms; `lg` (48px) sheets; `sm` (32px) inline profile/status;
     * `buy` / `buyLg` prediction buys; `sport` / `sportChip` / `outcome` sport chips;
     * `compact` claim/sell; `pill` token perps; `nav` View More. See /ui/guidelines/button.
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
            // PredictionMarketBuyButtons large: h-12 rounded-full px-3 text-base (pre-#12653).
            'h-12 min-w-0 flex-1 shrink-0 truncate rounded-full px-3 text-base font-bold': size === 'buyLg',
            // SportBuyButtons: h-auto … px-2 py-1.5 text-sm font-bold leading-6 (pre-#12653).
            'h-auto w-auto min-w-0 overflow-hidden rounded-lg px-2 py-1.5 text-sm leading-6 font-bold':
                size === 'sport',
            // SportTimelineActivityCard buy: same shrink behaviour as sport, normal weight (pre-#12653).
            'h-9 w-auto min-w-0 overflow-hidden rounded-lg px-2 text-xs leading-6 font-normal md:text-sm':
                size === 'sportChip',
            // PredictionSportsCell team outcome: rounded-lg px-2 text-sm (pre-#12653).
            'h-auto w-auto min-w-0 overflow-hidden rounded-lg px-2 text-sm font-normal': size === 'outcome',
            // PredictionPositionAction Claim/Sell: text-xs py-2, no horizontal padding / min-w (pre-#12653).
            'box-border h-8 w-auto flex-none rounded-lg px-0 py-2 text-xs leading-normal font-normal whitespace-nowrap':
                size === 'compact',
            // TokenPerpsButtons: content-width pill (pre-#12653).
            'text-medium w-auto flex-none rounded-full px-3 py-2 leading-4 font-bold md:px-4': size === 'pill',
            // PredictionSourceNav "View More": h-[30px] rounded-full px-3 (pre-#12653).
            'h-[30px] w-auto flex-none rounded-full px-3 font-normal': size === 'nav',
        },
        useTone
            ? {
                  'bg-main text-primaryBottom': variant === 'primary',
                  'border-main text-fourMain border-opacity-40 border': variant === 'secondary',
                  'bg-dangerSolid text-white': variant === 'danger',
                  'bg-successSolid text-white': variant === 'success',
                  'bg-success/20 text-success': variant === 'successSoft',
                  'bg-danger/20 text-danger': variant === 'dangerSoft',
                  // Draw / neutral chips: light bg03, dark bg02 (old sport buy softColor / drawStyle).
                  'bg-bg03 text-lightMain dark:bg-bg02': variant === 'neutral' || variant === 'draw',
              }
            : undefined,
        {
            'text-medium h-8 w-auto min-w-[112px] flex-none rounded-lg px-5 leading-normal font-semibold whitespace-nowrap':
                size === 'sm',
        },
        className,
    );
}
