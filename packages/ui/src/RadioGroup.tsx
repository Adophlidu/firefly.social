'use client';

import { CircleIcon } from '@dimensiondev/icons/CircleIcon';
import { cn } from '@dimensiondev/utils/cn';
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { type ComponentPropsWithoutRef, type ElementRef, forwardRef, memo } from 'react';

export interface RadioGroupProps extends ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root> {}

export const RadioGroup = memo(
    forwardRef<ElementRef<typeof RadioGroupPrimitive.Root>, RadioGroupProps>(function RadioGroup(
        { className, ...rest },
        ref,
    ) {
        return <RadioGroupPrimitive.Root {...rest} ref={ref} className={cn('grid gap-2', className)} />;
    }),
);

export interface RadioGroupItemProps extends ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item> {}

export const RadioGroupItem = memo(
    forwardRef<ElementRef<typeof RadioGroupPrimitive.Item>, RadioGroupItemProps>(function RadioGroupItem(
        { className, ...rest },
        ref,
    ) {
        return (
            <RadioGroupPrimitive.Item
                ref={ref}
                {...rest}
                className={cn(
                    'border-fieldBorder text-main ring-highlight aspect-square size-4 rounded-full border',
                    'focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
                    className,
                )}
            >
                <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
                    <CircleIcon className="size-2.5 fill-current" />
                </RadioGroupPrimitive.Indicator>
            </RadioGroupPrimitive.Item>
        );
    }),
);
