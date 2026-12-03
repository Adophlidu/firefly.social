import { cn } from '@dimensiondev/utils/cn';

// Kept out of ActionButton.tsx: that module is 'use client', so a server component could not call this.

export type ActionButtonVariant = 'primary' | 'secondary' | 'danger' | 'success' | 'successSoft' | 'dangerSoft';

export interface ActionButtonStyle {
    variant?: ActionButtonVariant;
    /**
     * `md` (40px) fills the row for modal and form actions; `lg` (48px) is for bottom sheets and drawers;
     * `sm` is an inline 32px button for profile/status rows. See /ui/guidelines/button.
     */
    size?: 'sm' | 'md' | 'lg';
    /**
     * When set, the button fills with this team / outcome colour and the variant fill is skipped.
     * Readable text colour is applied by ActionButton itself.
     */
    color?: string;
}

/** The ActionButton classes, for an element that must look like one without being a button, such as a link. */
export function actionButtonClassName({
    variant = 'primary',
    size = 'md',
    color,
    className,
}: ActionButtonStyle & { className?: string } = {}) {
    const useTone = !color;

    return cn(
        'flex w-full flex-1 items-center justify-center gap-1 rounded-full px-4 font-bold',
        {
            'text-medium h-10': size === 'md',
            'h-12 text-base': size === 'lg',
        },
        useTone
            ? {
                  'bg-main text-primaryBottom': variant === 'primary',
                  'border-main text-fourMain border border-opacity-40': variant === 'secondary',
                  'bg-dangerSolid text-white': variant === 'danger',
                  'bg-successSolid text-white': variant === 'success',
                  'bg-success/20 text-success': variant === 'successSoft',
                  'bg-danger/20 text-danger': variant === 'dangerSoft',
              }
            : undefined,
        {
            'text-medium h-8 w-auto min-w-[112px] flex-none whitespace-nowrap rounded-lg px-5 font-semibold leading-normal':
                size === 'sm',
        },
        className,
    );
}
