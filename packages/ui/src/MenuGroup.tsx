'use client';

import { cn } from '@dimensiondev/utils/cn';
import { MenuItems, type MenuItemsProps } from '@headlessui/react';
import type { MouseEvent } from 'react';

export interface MenuGroupProps extends MenuItemsProps {
    ref?: React.ForwardedRef<HTMLElement>;
    /** No gap between items and tighter vertical padding, for lists of MenuListItem rows. */
    dense?: boolean;
}

function stopEvent(event: MouseEvent | TouchEvent) {
    event.stopPropagation();
    event.preventDefault();
}

export function MenuGroup({ className, children, ref, dense, onClick = stopEvent, ...rest }: MenuGroupProps) {
    return (
        <MenuItems
            ref={ref}
            className={cn(
                'z-menu border-line bg-primaryBottom text-main flex w-max flex-col gap-2 overflow-hidden whitespace-nowrap rounded-2xl border py-3 text-base outline-none',
                { 'gap-0 py-1.5': !!dense },
                typeof className === 'string' ? className : '',
            )}
            onClick={onClick}
            anchor="bottom end"
            // Headless defaults `modal` to true, which marks the rest of the page inert.
            // A click on that inert page never reaches the menu on some browsers, so the
            // panel stays open until the trigger is pressed again. Dropdowns should dismiss
            // on an outside click; callers can still pass `modal` to opt back in.
            modal={false}
            {...rest}
        >
            {children}
        </MenuItems>
    );
}
