import { cva } from '#/cva.js';

// Kept out of ActionButton.tsx: that module is 'use client', so a server component could not call this.

export type ActionButtonVariant =
    | 'primary'
    | 'secondary'
    | 'ghost'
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
    | 'modal'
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
     * `md` (40px) modals/forms; `lg` (48px) sheets; `modal` lg below md, md from md up; `sm` (32px) inline profile/status;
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

// Each fixed height is repeated as min-h: the base `flex-1` sets flex-basis 0, which overrides `h-*` in a
// column flex container and would collapse the button to its line height.
const actionButton = cva('flex w-full flex-1 items-center justify-center gap-1 rounded-full px-4 font-bold', {
    variants: {
        size: {
            // `sm` utilities (rounded-lg, px-5, font-semibold, w-auto) replace the base via cn().
            sm: 'text-medium h-8 min-h-8 w-auto min-w-[112px] flex-none whitespace-nowrap rounded-lg px-5 font-semibold leading-normal',
            md: 'text-medium h-10 min-h-10',
            lg: 'h-12 min-h-12 text-base',
            // lg while a Modal is a bottom sheet, md once it is a centred dialog (md and up).
            modal: 'md:text-medium h-12 min-h-12 text-base md:h-10 md:min-h-10',
            // PredictionMarketBuyButtons small: h-9 rounded-lg px-3 text-sm font-bold (pre-#12653).
            buy: 'h-9 min-h-9 min-w-0 flex-1 shrink-0 truncate rounded-lg px-3 text-sm font-bold',
            // PredictionMarketBuyButtons large: h-12 rounded-full px-3 text-base (pre-#12653).
            buyLg: 'h-12 min-h-12 min-w-0 flex-1 shrink-0 truncate rounded-full px-3 text-base font-bold',
            // SportBuyButtons: h-auto … px-2 py-1.5 text-sm font-bold leading-6 (pre-#12653).
            sport: 'h-auto w-auto min-w-0 overflow-hidden rounded-lg px-2 py-1.5 text-sm font-bold leading-6',
            // SportTimelineActivityCard buy: same shrink behaviour as sport, normal weight (pre-#12653).
            sportChip:
                'h-9 min-h-9 w-auto min-w-0 overflow-hidden rounded-lg px-2 text-xs font-normal leading-6 md:text-sm',
            // PredictionSportsCell team outcome: rounded-lg px-2 text-sm (pre-#12653).
            outcome: 'h-auto w-auto min-w-0 overflow-hidden rounded-lg px-2 text-sm font-normal',
            // PredictionPositionAction Claim/Sell: text-xs py-2, no horizontal padding / min-w (pre-#12653).
            compact:
                'box-border h-8 min-h-8 w-auto flex-none whitespace-nowrap rounded-lg px-0 py-2 text-xs font-normal leading-normal',
            // TokenPerpsButtons: content-width pill (pre-#12653).
            pill: 'text-medium w-auto flex-none rounded-full px-3 py-2 font-bold leading-4 md:px-4',
            // PredictionSourceNav "View More": h-[30px] rounded-full px-3 (pre-#12653).
            nav: 'h-[30px] min-h-[30px] w-auto flex-none rounded-full px-3 font-normal',
        },
        variant: {
            primary: 'bg-main text-primaryBottom',
            secondary: 'border-main text-fourMain border border-opacity-40',
            // Borderless toolbar button; a toggle passes `aria-pressed` to fill while on.
            ghost: 'text-second hover:bg-lightBg hover:text-main aria-pressed:bg-lightBg aria-pressed:text-main transition-colors',
            danger: 'bg-dangerSolid text-white',
            success: 'bg-successSolid text-white',
            successSoft: 'bg-success/20 text-success',
            dangerSoft: 'bg-danger/20 text-danger',
            // `soft` has no built-in fill; ActionButton applies teamColorSoftStyle when `color` is set.
            soft: '',
            // Draw / neutral chips: light bg03, dark bg02 (old sport buy softColor / drawStyle).
            neutral: 'bg-bg03 text-lightMain dark:bg-bg02',
            draw: 'bg-bg03 text-lightMain dark:bg-bg02',
        },
    },
    defaultVariants: {
        size: 'md',
        variant: 'primary',
    },
});

/** The ActionButton classes, for an element that must look like one without being a button, such as a link. */
export function actionButtonClassName({
    variant = 'primary',
    size = 'md',
    color,
    className,
}: ActionButtonStyle & { className?: string } = {}) {
    const useTone = !actionButtonUsesTeamColor(variant, color);
    return actionButton({
        size,
        // Team colour replaces the tone classes; `null` skips the variant axis (including the default).
        variant: useTone ? variant : null,
        className,
    });
}
