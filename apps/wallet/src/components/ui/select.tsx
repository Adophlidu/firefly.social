import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import * as SelectPrimitive from '@radix-ui/react-select';
import * as React from 'react';

/**
 * The five parts below are everything the app still mounts. The scroll buttons, group,
 * label and separator that shadcn ships were never used by any call site and are gone.
 *
 * Unlike the other controls unified in this branch, this one stays on Radix, and both
 * call sites left here need it. `SelectContent` below sizes its viewport off
 * `--radix-select-trigger-height` / `--radix-select-trigger-width`, which only Radix's
 * popper publishes — that is one shared component, so every consumer of this file
 * depends on it. `PerpsAdjustMarginDrawer` additionally renders
 * inside a modal Radix Dialog / vaul drawer, whose trapped `FocusScope` pulls focus back
 * out of any portal that does not register with Radix's focus-scope stack — Radix Select
 * does, a Headless UI Listbox does not, so arrow-key navigation would break there too.
 */

const Select = SelectPrimitive.Root;

const SelectValue = SelectPrimitive.Value;

const SelectTrigger = React.forwardRef<
    React.ElementRef<typeof SelectPrimitive.Trigger>,
    React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
    <SelectPrimitive.Trigger
        ref={ref}
        className={classNames(
            'flex h-10 w-full items-center justify-between whitespace-nowrap rounded-md border border-line bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background focus:outline-none focus:ring-0 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-[placeholder]:text-second [&>span]:line-clamp-1',
            className,
        )}
        {...props}
    >
        {children}
        <SelectPrimitive.Icon asChild>
            <ChevronDownIcon className="size-4 opacity-50" />
        </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
));
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const SelectContent = React.forwardRef<
    React.ElementRef<typeof SelectPrimitive.Content>,
    React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content> & {
        viewPortClassName?: string;
    }
>(({ className, children, position = 'popper', viewPortClassName, ...props }, ref) => (
    <SelectPrimitive.Portal>
        <SelectPrimitive.Content
            ref={ref}
            className={classNames(
                'relative z-50 max-h-[--radix-select-content-available-height] min-w-32 origin-[--radix-select-content-transform-origin] overflow-y-auto overflow-x-hidden rounded-md border border-line bg-primaryBottom text-main shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
                {
                    'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1':
                        position === 'popper',
                },
                className,
            )}
            position={position}
            {...props}
        >
            <SelectPrimitive.Viewport
                className={classNames(
                    'p-1',
                    {
                        'h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]':
                            position === 'popper',
                    },
                    viewPortClassName,
                )}
            >
                {children}
            </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
));
SelectContent.displayName = SelectPrimitive.Content.displayName;

const SelectItem = React.forwardRef<
    React.ElementRef<typeof SelectPrimitive.Item>,
    React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
    <SelectPrimitive.Item
        ref={ref}
        className={classNames(
            'focus:bg-accent focus:text-accent-foreground relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
            className,
        )}
        {...props}
    >
        <span className="absolute right-2 flex size-3.5 items-center justify-center">
            <SelectPrimitive.ItemIndicator>
                <CheckIcon className="size-4" />
            </SelectPrimitive.ItemIndicator>
        </span>
        <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;

export { Select, SelectContent, SelectItem, SelectTrigger, SelectValue };
