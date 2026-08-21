'use client';

import { CheckIcon } from '@heroicons/react/24/outline';
import { memo, type Ref } from 'react';

import { ChatModelIcon } from '#/components/ChatModelIcon.js';
import { type ChatModelId, getChatModelOptions } from '#/lib/models.js';

interface ChatModelMenuProps {
    selectedModelId: ChatModelId;
    onSelect: (modelId: ChatModelId) => void;
    ref?: Ref<HTMLDivElement>;
}

export const ChatModelMenu = memo(function ChatModelMenu({ selectedModelId, onSelect, ref }: ChatModelMenuProps) {
    const options = getChatModelOptions();
    return (
        <div
            ref={ref}
            className="absolute bottom-full right-0 z-10 mb-2 w-56 overflow-hidden rounded-2xl border border-line bg-primaryBottom shadow-popover"
        >
            <div className="flex flex-col gap-0.5 p-2">
                {options.map((option) => (
                    <button
                        key={option.id}
                        type="button"
                        className="flex items-center justify-between gap-2 rounded-xl p-2 text-left hover:bg-lightBg"
                        onClick={() => onSelect(option.id)}
                    >
                        <span className="flex items-center gap-1.5">
                            <span className="px-2">
                                <ChatModelIcon modelId={option.id} className="shrink-0 text-main" />
                            </span>
                            <span className="flex flex-col">
                                <span className="text-sm text-main">{option.label}</span>
                                <span className="text-xs text-second">{option.description}</span>
                            </span>
                        </span>
                        {option.id === selectedModelId ? (
                            <CheckIcon width={16} height={16} strokeWidth={2.5} className="shrink-0 text-main" />
                        ) : null}
                    </button>
                ))}
            </div>
        </div>
    );
});
