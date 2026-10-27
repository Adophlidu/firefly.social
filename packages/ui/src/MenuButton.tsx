'use client';

import { cn } from '@dimensiondev/utils/cn';
import { type HTMLProps, memo } from 'react';

export const MenuButton = memo(function MenuButton(props: HTMLProps<HTMLButtonElement>) {
    return (
        <button
            {...props}
            type={props.type as 'button'}
            className={cn(
                // outline-0 (not outline-none): Tailwind's outline-none keeps a 2px transparent
                // outline with offset, which still paints outside a rounded menu panel on focus.
                'flex h-8 items-center space-x-2 px-3 py-1 outline-0',
                props.disabled
                    ? 'cursor-not-allowed opacity-50'
                    : 'hover:bg-bg focus-visible:bg-bg data-[focus]:bg-bg cursor-pointer',
                props.className,
            )}
            onClick={(event) => {
                if (props.disabled) return;
                props.onClick?.(event);
            }}
        />
    );
});
