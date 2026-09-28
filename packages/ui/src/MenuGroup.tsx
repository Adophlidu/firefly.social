'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { MenuItems, type MenuItemsProps } from '@headlessui/react';
import type { MouseEvent } from 'react';

export interface MenuGroupProps extends MenuItemsProps {
    ref?: React.ForwardedRef<HTMLElement>;
}

function stopEvent(event: MouseEvent | TouchEvent) {
    event.stopPropagation();
    event.preventDefault();
}

export function MenuGroup({ className, children, ref, onClick = stopEvent, ...rest }: MenuGroupProps) {
    return (
        <MenuItems
            ref={ref}
            className={classNames(
                'z-menu border-line bg-primaryBottom text-main flex w-max flex-col gap-2 overflow-hidden whitespace-nowrap rounded-2xl border py-3 text-base outline-none',
                typeof className === 'string' ? className : '',
            )}
            onClick={onClick}
            anchor="bottom end"
            {...rest}
        >
            {children}
        </MenuItems>
    );
}
