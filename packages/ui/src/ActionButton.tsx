'use client';

import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

export interface ActionButtonProps extends ClickableButtonProps {
    variant?: 'primary' | 'secondary' | 'danger';
    /**
     * `md` (40px) fills the row for modal and form actions; `lg` (48px) is for bottom sheets and drawers;
     * `sm` is an inline 32px button for profile/status rows. See /ui/guidelines/button.
     */
    size?: 'sm' | 'md' | 'lg';
}

export const ActionButton = memo<ActionButtonProps>(function ActionButton({
    children,
    variant = 'primary',
    size = 'md',
    ref,
    ...props
}) {
    return (
        <ClickableButton
            {...props}
            ref={ref}
            className={cn(
                'flex w-full flex-1 items-center justify-center gap-1 rounded-full px-4 font-bold',
                {
                    'text-medium h-10': size === 'md',
                    'h-12 text-base': size === 'lg',
                },
                {
                    'bg-main text-primaryBottom': variant === 'primary',
                    'border-main text-fourMain border border-opacity-40': variant === 'secondary',
                    'bg-commonDanger text-white': variant === 'danger',
                },
                {
                    'text-medium h-8 w-auto min-w-[112px] flex-none whitespace-nowrap rounded-lg px-5 font-semibold leading-normal':
                        size === 'sm',
                },
                props.className,
            )}
        >
            {children}
        </ClickableButton>
    );
});
