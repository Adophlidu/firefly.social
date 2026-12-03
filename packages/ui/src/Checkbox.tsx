'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { cn } from '@dimensiondev/utils/cn';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { type ComponentPropsWithoutRef, type ElementRef, forwardRef, memo } from 'react';

export interface CheckboxProps extends ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> {}

export const Checkbox = memo(
    forwardRef<ElementRef<typeof CheckboxPrimitive.Root>, CheckboxProps>(function Checkbox(
        { className, ...rest },
        ref,
    ) {
        return (
            <CheckboxPrimitive.Root
                ref={ref}
                {...rest}
                className={cn(
                    'border-line ring-highlight/40 peer size-4 shrink-0 rounded border',
                    'focus-visible:outline-none focus-visible:ring-2',
                    'disabled:cursor-not-allowed disabled:opacity-50',
                    'data-[state=checked]:border-highlight data-[state=checked]:bg-highlight data-[state=checked]:text-white',
                    className,
                )}
            >
                <CheckboxPrimitive.Indicator className={cn('flex items-center justify-center text-current')}>
                    <CheckIcon className="size-4" />
                </CheckboxPrimitive.Indicator>
            </CheckboxPrimitive.Root>
        );
    }),
);
