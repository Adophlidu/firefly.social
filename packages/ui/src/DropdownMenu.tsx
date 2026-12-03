'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { CircleIcon } from '@dimensiondev/icons/CircleIcon';
import { cn } from '@dimensiondev/utils/cn';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { type ComponentPropsWithoutRef, type ElementRef, type HTMLAttributes, forwardRef, memo } from 'react';

export const DropdownMenuRoot = DropdownMenuPrimitive.Root;
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
export const DropdownMenuGroup = DropdownMenuPrimitive.Group;
export const DropdownMenuPortal = DropdownMenuPrimitive.Portal;
export const DropdownMenuSub = DropdownMenuPrimitive.Sub;
export const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;

export interface DropdownMenuSubTriggerProps extends ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger> {
    inset?: boolean;
}

export const DropdownMenuSubTrigger = memo(
    forwardRef<ElementRef<typeof DropdownMenuPrimitive.SubTrigger>, DropdownMenuSubTriggerProps>(
        function DropdownMenuSubTrigger({ className, inset, children, ...rest }, ref) {
            return (
                <DropdownMenuPrimitive.SubTrigger
                    ref={ref}
                    {...rest}
                    className={cn(
                        'flex cursor-default select-none items-center gap-2 rounded-lg px-2 py-1.5 text-sm outline-none',
                        'focus:bg-lightBottom data-[state=open]:bg-lightBottom',
                        inset ? 'pl-8' : undefined,
                        className,
                    )}
                >
                    {children}
                    <ChevronRightIcon className="ml-auto size-4" />
                </DropdownMenuPrimitive.SubTrigger>
            );
        },
    ),
);

export interface DropdownMenuSubContentProps
    extends ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent> {}

export const DropdownMenuSubContent = memo(
    forwardRef<ElementRef<typeof DropdownMenuPrimitive.SubContent>, DropdownMenuSubContentProps>(
        function DropdownMenuSubContent({ className, ...rest }, ref) {
            return (
                <DropdownMenuPrimitive.SubContent
                    ref={ref}
                    {...rest}
                    className={cn(
                        'bg-bgModal text-main z-50 min-w-[8rem] overflow-hidden rounded-xl border border-secondaryLine p-1 shadow-popover',
                        'data-[state=open]:animate-in data-[state=closed]:animate-out',
                        'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
                        'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
                        'data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2',
                        'data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
                        className,
                    )}
                />
            );
        },
    ),
);

export interface DropdownMenuContentProps extends ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content> {}

export const DropdownMenuContent = memo(
    forwardRef<ElementRef<typeof DropdownMenuPrimitive.Content>, DropdownMenuContentProps>(
        function DropdownMenuContent({ className, sideOffset = 4, ...rest }, ref) {
            return (
                <DropdownMenuPrimitive.Portal>
                    <DropdownMenuPrimitive.Content
                        ref={ref}
                        sideOffset={sideOffset}
                        {...rest}
                        className={cn(
                            'bg-bgModal text-main z-50 min-w-[8rem] overflow-hidden rounded-xl border border-secondaryLine p-1 shadow-popover',
                            'data-[state=open]:animate-in data-[state=closed]:animate-out',
                            'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
                            'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
                            'data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2',
                            'data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
                            className,
                        )}
                    />
                </DropdownMenuPrimitive.Portal>
            );
        },
    ),
);

export interface DropdownMenuItemProps extends ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> {
    inset?: boolean;
}

export const DropdownMenuItem = memo(
    forwardRef<ElementRef<typeof DropdownMenuPrimitive.Item>, DropdownMenuItemProps>(function DropdownMenuItem(
        { className, inset, ...rest },
        ref,
    ) {
        return (
            <DropdownMenuPrimitive.Item
                ref={ref}
                {...rest}
                className={cn(
                    'relative flex cursor-default select-none items-center gap-2 rounded-lg px-2 py-1.5 text-sm outline-none transition-colors',
                    'focus:bg-lightBottom data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
                    "[&_svg:not([class*='size-'])]:size-4",
                    inset ? 'pl-8' : undefined,
                    className,
                )}
            />
        );
    }),
);

export interface DropdownMenuCheckboxItemProps
    extends ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem> {}

export const DropdownMenuCheckboxItem = memo(
    forwardRef<ElementRef<typeof DropdownMenuPrimitive.CheckboxItem>, DropdownMenuCheckboxItemProps>(
        function DropdownMenuCheckboxItem({ className, children, checked, ...rest }, ref) {
            return (
                <DropdownMenuPrimitive.CheckboxItem
                    ref={ref}
                    checked={checked}
                    {...rest}
                    className={cn(
                        'relative flex cursor-default select-none items-center gap-2 rounded-lg py-1.5 pl-8 pr-2 text-sm outline-none transition-colors',
                        'focus:bg-lightBottom data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
                        className,
                    )}
                >
                    <span className="absolute left-2 flex size-3.5 items-center justify-center">
                        <DropdownMenuPrimitive.ItemIndicator>
                            <CheckIcon className="size-4" />
                        </DropdownMenuPrimitive.ItemIndicator>
                    </span>
                    {children}
                </DropdownMenuPrimitive.CheckboxItem>
            );
        },
    ),
);

export interface DropdownMenuRadioItemProps extends ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem> {}

export const DropdownMenuRadioItem = memo(
    forwardRef<ElementRef<typeof DropdownMenuPrimitive.RadioItem>, DropdownMenuRadioItemProps>(
        function DropdownMenuRadioItem({ className, children, ...rest }, ref) {
            return (
                <DropdownMenuPrimitive.RadioItem
                    ref={ref}
                    {...rest}
                    className={cn(
                        'relative flex cursor-default select-none items-center gap-2 rounded-lg py-1.5 pl-8 pr-2 text-sm outline-none transition-colors',
                        'focus:bg-lightBottom data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
                        className,
                    )}
                >
                    <span className="absolute left-2 flex size-3.5 items-center justify-center">
                        <DropdownMenuPrimitive.ItemIndicator>
                            <CircleIcon className="size-2 fill-current" />
                        </DropdownMenuPrimitive.ItemIndicator>
                    </span>
                    {children}
                </DropdownMenuPrimitive.RadioItem>
            );
        },
    ),
);

export const DropdownMenuLabel = memo(
    forwardRef<
        ElementRef<typeof DropdownMenuPrimitive.Label>,
        ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label> & { inset?: boolean }
    >(function DropdownMenuLabel({ className, inset, ...rest }, ref) {
        return (
            <DropdownMenuPrimitive.Label
                ref={ref}
                {...rest}
                className={cn('px-2 py-1.5 text-sm font-semibold', inset ? 'pl-8' : undefined, className)}
            />
        );
    }),
);

export const DropdownMenuSeparator = memo(
    forwardRef<
        ElementRef<typeof DropdownMenuPrimitive.Separator>,
        ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
    >(function DropdownMenuSeparator({ className, ...rest }, ref) {
        return (
            <DropdownMenuPrimitive.Separator
                ref={ref}
                {...rest}
                className={cn('bg-line -mx-1 my-1 h-px', className)}
            />
        );
    }),
);

export const DropdownMenuShortcut = memo<HTMLAttributes<HTMLSpanElement>>(function DropdownMenuShortcut({
    className,
    ...rest
}) {
    return <span {...rest} className={cn('text-third ml-auto text-xs tracking-widest', className)} />;
});
