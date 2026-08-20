'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { memo, type Ref } from 'react';

export interface ChatCommand {
    name: string;
    description: string;
}

interface ChatCommandMenuProps {
    commands: ChatCommand[];
    highlightedIndex: number;
    onHover: (index: number) => void;
    onSelect: (name: string) => void;
    ref?: Ref<HTMLDivElement>;
}

export const ChatCommandMenu = memo(function ChatCommandMenu({
    commands,
    highlightedIndex,
    onHover,
    onSelect,
    ref,
}: ChatCommandMenuProps) {
    return (
        <div
            ref={ref}
            className="absolute bottom-full left-0 mb-2 w-auto max-w-md overflow-hidden rounded-2xl border border-line bg-primaryBottom shadow-popover"
        >
            <div className="px-3 pb-1 pt-3 text-xs font-medium text-second">Commands</div>
            <div className="flex flex-col gap-0.5 p-2">
                {commands.map((command, index) => (
                    <button
                        key={command.name}
                        type="button"
                        className={classNames('flex items-baseline gap-2 whitespace-nowrap rounded-xl p-2 text-left', {
                            'bg-lightBg': index === highlightedIndex,
                        })}
                        onMouseEnter={() => onHover(index)}
                        onClick={() => onSelect(command.name)}
                    >
                        <span className="text-sm font-bold text-main">{command.name}</span>
                        <span className="truncate text-sm text-second">{command.description}</span>
                    </button>
                ))}
            </div>
        </div>
    );
});
