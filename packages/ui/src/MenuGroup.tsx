'use client';

import { cn } from '@dimensiondev/utils/cn';
import { MenuItems, type MenuItemsProps } from '@headlessui/react';
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react';

export interface MenuGroupProps extends MenuItemsProps {
    ref?: React.ForwardedRef<HTMLElement>;
    /** No gap between items and tighter vertical padding, for lists of MenuListItem rows. */
    dense?: boolean;
}

function stopEvent(event: MouseEvent | TouchEvent) {
    event.stopPropagation();
    event.preventDefault();
}

/**
 * The panel takes focus from a text field as :focus-visible even when a mouse opened it, so
 * `data-pointer` records that the pointer drives the menu. It lives on the DOM node only: the
 * node is recreated on every open, which resets it.
 */
function markPointer(event: PointerEvent<HTMLElement>) {
    // Browsers also fire a move when the panel appears under a resting cursor.
    if (event.movementX === 0 && event.movementY === 0) return;
    event.currentTarget.setAttribute('data-pointer', '');
}

function markKeyboard(event: KeyboardEvent<HTMLElement>) {
    event.currentTarget.removeAttribute('data-pointer');
}

/**
 * `group/menu` lets items draw a keyboard focus ring: headless keeps DOM focus on this panel
 * (aria-activedescendant), so the ring shows on the `data-focus` item while the panel matches
 * :focus-visible and has no `data-pointer`.
 */
export function MenuGroup({ className, children, ref, dense, onClick = stopEvent, ...rest }: MenuGroupProps) {
    return (
        <MenuItems
            ref={ref}
            className={cn(
                'group/menu z-menu border-line bg-primaryBottom text-main flex w-max flex-col gap-1 overflow-hidden whitespace-nowrap rounded-2xl border py-3 text-base outline-none',
                { 'gap-0 py-1.5': !!dense },
                typeof className === 'string' ? className : '',
            )}
            onClick={onClick}
            onPointerMoveCapture={markPointer}
            onKeyDownCapture={markKeyboard}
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
