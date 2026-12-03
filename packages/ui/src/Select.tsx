'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ChevronUpIcon } from '@dimensiondev/icons/ChevronUpIcon';
import { cn } from '@dimensiondev/utils/cn';
import * as SelectPrimitive from '@radix-ui/react-select';
import { type ComponentPropsWithoutRef, type ElementRef, forwardRef, memo } from 'react';

export const SelectRoot = SelectPrimitive.Root;
export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;

export interface SelectTriggerProps extends ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> {}

export const SelectTrigger = memo(
    forwardRef<ElementRef<typeof SelectPrimitive.Trigger>, SelectTriggerProps>(function SelectTrigger(
        { className, children, ...rest },
        ref,
    ) {
        return (
            <SelectPrimitive.Trigger
                ref={ref}
                {...rest}
                className={cn(
                    'border-line bg-bgModal flex h-10 w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm',
                    'ring-highlight placeholder:text-third',
                    'focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
                    "[&>span]:line-clamp-1 [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
                    className,
                )}
            >
                {children}
                <SelectPrimitive.Icon asChild>
                    <ChevronDownIcon className="opacity-50" />
                </SelectPrimitive.Icon>
            </SelectPrimitive.Trigger>
        );
    }),
);

export interface SelectScrollUpButtonProps extends ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton> {}

export const SelectScrollUpButton = memo(
    forwardRef<ElementRef<typeof SelectPrimitive.ScrollUpButton>, SelectScrollUpButtonProps>(
        function SelectScrollUpButton({ className, ...rest }, ref) {
            return (
                <SelectPrimitive.ScrollUpButton
                    ref={ref}
                    {...rest}
                    className={cn('flex cursor-default items-center justify-center py-1', className)}
                >
                    <ChevronUpIcon className="size-4" />
                </SelectPrimitive.ScrollUpButton>
            );
        },
    ),
);

export interface SelectScrollDownButtonProps extends ComponentPropsWithoutRef<
    typeof SelectPrimitive.ScrollDownButton
> {}

export const SelectScrollDownButton = memo(
    forwardRef<ElementRef<typeof SelectPrimitive.ScrollDownButton>, SelectScrollDownButtonProps>(
        function SelectScrollDownButton({ className, ...rest }, ref) {
            return (
                <SelectPrimitive.ScrollDownButton
                    ref={ref}
                    {...rest}
                    className={cn('flex cursor-default items-center justify-center py-1', className)}
                >
                    <ChevronDownIcon className="size-4" />
                </SelectPrimitive.ScrollDownButton>
            );
        },
    ),
);

export interface SelectContentProps extends ComponentPropsWithoutRef<typeof SelectPrimitive.Content> {}

export const SelectContent = memo(
    forwardRef<ElementRef<typeof SelectPrimitive.Content>, SelectContentProps>(function SelectContent(
        { className, children, position = 'popper', ...rest },
        ref,
    ) {
        return (
            <SelectPrimitive.Portal>
                <SelectPrimitive.Content
                    ref={ref}
                    position={position}
                    {...rest}
                    className={cn(
                        'bg-bgModal text-main border-secondaryLine shadow-popover relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-xl border',
                        'motion-safe:data-[state=open]:animate-in motion-safe:data-[state=closed]:animate-out',
                        'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
                        'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
                        'data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2',
                        'data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
                        position === 'popper'
                            ? 'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1'
                            : undefined,
                        className,
                    )}
                >
                    <SelectScrollUpButton />
                    <SelectPrimitive.Viewport
                        className={cn(
                            'p-1',
                            position === 'popper'
                                ? 'h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]'
                                : undefined,
                        )}
                    >
                        {children}
                    </SelectPrimitive.Viewport>
                    <SelectScrollDownButton />
                </SelectPrimitive.Content>
            </SelectPrimitive.Portal>
        );
    }),
);

export const SelectLabel = memo(
    forwardRef<ElementRef<typeof SelectPrimitive.Label>, ComponentPropsWithoutRef<typeof SelectPrimitive.Label>>(
        function SelectLabel({ className, ...rest }, ref) {
            return (
                <SelectPrimitive.Label
                    ref={ref}
                    {...rest}
                    className={cn('py-1.5 pl-8 pr-2 text-sm font-semibold', className)}
                />
            );
        },
    ),
);

export interface SelectItemProps extends ComponentPropsWithoutRef<typeof SelectPrimitive.Item> {}

export const SelectItem = memo(
    forwardRef<ElementRef<typeof SelectPrimitive.Item>, SelectItemProps>(function SelectItem(
        { className, children, ...rest },
        ref,
    ) {
        return (
            <SelectPrimitive.Item
                ref={ref}
                {...rest}
                className={cn(
                    'relative flex w-full cursor-default select-none items-center gap-2 rounded-lg py-1.5 pl-8 pr-2 text-sm outline-none',
                    'focus:bg-lightBottom data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
                    "[&_svg:not([class*='size-'])]:size-4",
                    className,
                )}
            >
                <span className="absolute left-2 flex size-3.5 items-center justify-center">
                    <SelectPrimitive.ItemIndicator>
                        <CheckIcon className="size-4" />
                    </SelectPrimitive.ItemIndicator>
                </span>
                <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
            </SelectPrimitive.Item>
        );
    }),
);

export const SelectSeparator = memo(
    forwardRef<
        ElementRef<typeof SelectPrimitive.Separator>,
        ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
    >(function SelectSeparator({ className, ...rest }, ref) {
        return <SelectPrimitive.Separator ref={ref} {...rest} className={cn('bg-line -mx-1 my-1 h-px', className)} />;
    }),
);
