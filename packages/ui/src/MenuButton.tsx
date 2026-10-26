'use client';

import { cn } from '@dimensiondev/utils/cn';
import { type HTMLProps, memo } from 'react';

export const MenuButton = memo(function MenuButton(props: HTMLProps<HTMLButtonElement>) {
    return (
        <button
            {...props}
            type={props.type as 'button'}
            className={cn(
                'flex h-8 items-center space-x-2 px-3 py-1',
                props.disabled ? 'cursor-not-allowed opacity-50' : 'hover:bg-bg data-[focus]:bg-bg cursor-pointer',
                props.className,
            )}
            onClick={(event) => {
                if (props.disabled) return;
                props.onClick?.(event);
            }}
        />
    );
});
