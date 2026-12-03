'use client';

import { cn } from '@dimensiondev/utils/cn';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { type ComponentPropsWithoutRef, type ElementRef, forwardRef, memo } from 'react';

export const PopoverRoot = PopoverPrimitive.Root;
/**
 * Radix ignores clicks whose default was prevented. ClickableButton-based
 * buttons (ActionButton, IconButton, ...) call preventDefault() unless
 * `enableDefault` is set, so pass `enableDefault` when using one as
 * `<PopoverTrigger asChild>`.
 */
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverAnchor = PopoverPrimitive.Anchor;

export interface PopoverContentProps extends ComponentPropsWithoutRef<typeof PopoverPrimitive.Content> {}

export const PopoverContent = memo(
    forwardRef<ElementRef<typeof PopoverPrimitive.Content>, PopoverContentProps>(function PopoverContent(
        { className, align = 'center', sideOffset = 4, ...rest },
        ref,
    ) {
        return (
            <PopoverPrimitive.Portal>
                <PopoverPrimitive.Content
                    ref={ref}
                    align={align}
                    sideOffset={sideOffset}
                    {...rest}
                    className={cn(
                        'bg-bgModal text-main border-secondaryLine shadow-popover z-50 w-72 rounded-xl border p-4 outline-none',
                        'motion-safe:data-[state=open]:animate-in motion-safe:data-[state=closed]:animate-out',
                        'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
                        'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
                        'data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2',
                        'data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
                        className,
                    )}
                />
            </PopoverPrimitive.Portal>
        );
    }),
);
