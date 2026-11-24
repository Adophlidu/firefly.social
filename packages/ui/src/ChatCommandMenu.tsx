'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, type Ref } from 'react';

export interface ChatCommand {
    name: string;
    description: string;
    /** Display name in any language, shown after `/name`. Plain text. */
    title?: string;
    /** What the command expects after `/name`, such as `[file] [pages]`. Plain text. */
    argumentHint?: string;
}

export interface ChatCommandMenuProps {
    commands: ChatCommand[];
    heading: string;
    /** Keyboard hint shown under the list. */
    tip?: string;
    highlightedIndex: number;
    onHover: (index: number) => void;
    onSelect: (name: string) => void;
    ref?: Ref<HTMLDivElement>;
}

export const ChatCommandMenu = memo(function ChatCommandMenu({
    commands,
    heading,
    tip,
    highlightedIndex,
    onHover,
    onSelect,
    ref,
}: ChatCommandMenuProps) {
    return (
        <div
            ref={ref}
            className="border-line bg-primaryBottom shadow-popover absolute bottom-full left-0 mb-2 w-auto max-w-md overflow-hidden rounded-2xl border"
        >
            <div className="text-second px-3 pb-1 pt-3 text-xs font-medium">{heading}</div>
            <div className="flex flex-col gap-0.5 p-2">
                {commands.map((command, index) => (
                    <button
                        key={command.name}
                        type="button"
                        className={cn('flex items-baseline gap-2 whitespace-nowrap rounded-xl p-2 text-left', {
                            'bg-lightBg': index === highlightedIndex,
                        })}
                        onMouseEnter={() => onHover(index)}
                        onClick={() => onSelect(command.name)}
                    >
                        <span className="text-main text-sm font-bold">/{command.name}</span>
                        {command.title ? <span className="text-main text-sm">{command.title}</span> : null}
                        {command.argumentHint ? (
                            <span className="text-second font-mono text-xs">{command.argumentHint}</span>
                        ) : null}
                        <span className="text-second truncate text-sm">{command.description}</span>
                    </button>
                ))}
            </div>
            {tip ? <div className="border-line text-second border-t px-3 py-2 text-xs">{tip}</div> : null}
        </div>
    );
});
