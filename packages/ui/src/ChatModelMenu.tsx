'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode, type Ref } from 'react';

export interface ChatModelMenuOption {
    id: string;
    label: string;
    description: string;
    icon?: ReactNode;
}

export interface ChatModelMenuProps {
    options: readonly ChatModelMenuOption[];
    selectedId: string;
    onSelect: (id: string) => void;
    /** Small heading above the options. */
    title?: ReactNode;
    /** Which side of the trigger the menu opens on. */
    placement?: 'top' | 'bottom';
    /** Which edge of the trigger the menu lines up with. */
    align?: 'start' | 'end';
    className?: string;
    ref?: Ref<HTMLDivElement>;
}

export const ChatModelMenu = memo(function ChatModelMenu({
    options,
    selectedId,
    onSelect,
    title,
    placement = 'top',
    align = 'end',
    className,
    ref,
}: ChatModelMenuProps) {
    return (
        <div
            ref={ref}
            role="menu"
            className={cn(
                'border-line bg-primaryBottom shadow-popover absolute z-10 w-56 overflow-hidden rounded-2xl border',
                placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
                align === 'end' ? 'right-0' : 'left-0',
                className,
            )}
        >
            <div className="flex flex-col gap-0.5 p-2">
                {title ? <div className="text-second px-2 pb-1 pt-1.5 text-xs">{title}</div> : null}
                {options.map((option) => (
                    <button
                        key={option.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={option.id === selectedId}
                        className="hover:bg-lightBg flex items-center justify-between gap-2 rounded-xl p-2 text-left"
                        onClick={() => onSelect(option.id)}
                    >
                        <span className="flex items-center gap-1.5">
                            {option.icon ? <span className="px-2">{option.icon}</span> : null}
                            <span className="flex flex-col">
                                <span className="text-main text-sm">{option.label}</span>
                                <span className="text-second text-xs">{option.description}</span>
                            </span>
                        </span>
                        {option.id === selectedId ? (
                            <CheckIcon width={16} height={16} strokeWidth={2.5} className="text-main shrink-0" />
                        ) : null}
                    </button>
                ))}
            </div>
        </div>
    );
});
