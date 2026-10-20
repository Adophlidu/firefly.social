'use client';

import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

export interface ActionButtonProps extends ClickableButtonProps {
    variant?: 'primary' | 'secondary' | 'danger';
    /** `md` fills the row for flows and confirmations; `sm` is an inline 32px pill for profile/status rows. */
    size?: 'md' | 'sm';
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
                'flex w-full flex-1 items-center justify-center rounded-full px-4 py-2 font-bold',
                {
                    'bg-main text-primaryBottom': variant === 'primary',
                    'border-main text-fourMain border border-opacity-40 py-2.5 text-sm leading-[18px]':
                        variant === 'secondary',
                    'bg-commonDanger text-white': variant === 'danger',
                },
                {
                    'text-medium h-8 w-auto min-w-[112px] flex-none whitespace-nowrap rounded-lg px-5 py-0 font-semibold leading-normal':
                        size === 'sm',
                },
                props.className,
            )}
        >
            {children}
        </ClickableButton>
    );
});
