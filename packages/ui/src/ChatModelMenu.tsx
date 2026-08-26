'use client';

import { CheckIcon } from '@heroicons/react/24/outline';
import { memo, type ReactNode, type Ref } from 'react';

export interface ChatModelMenuOption {
    id: string;
    label: string;
    description: string;
    icon: ReactNode;
}

export interface ChatModelMenuProps {
    options: readonly ChatModelMenuOption[];
    selectedId: string;
    onSelect: (id: string) => void;
    ref?: Ref<HTMLDivElement>;
}

export const ChatModelMenu = memo(function ChatModelMenu({
    options,
    selectedId,
    onSelect,
    ref,
}: ChatModelMenuProps) {
    return (
        <div
            ref={ref}
            className="border-line bg-primaryBottom shadow-popover absolute right-0 bottom-full z-10 mb-2 w-56 overflow-hidden rounded-2xl border"
        >
            <div className="flex flex-col gap-0.5 p-2">
                {options.map((option) => (
                    <button
                        key={option.id}
                        type="button"
                        className="hover:bg-lightBg flex items-center justify-between gap-2 rounded-xl p-2 text-left"
                        onClick={() => onSelect(option.id)}
                    >
                        <span className="flex items-center gap-1.5">
                            <span className="px-2">{option.icon}</span>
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
