'use client';

import { type ChatCommand, ChatCommandMenu } from '@dimensiondev/ui/ChatCommandMenu';
import { memo, useState } from 'react';

const COMMANDS: ChatCommand[] = [
    { name: 'compact', description: 'Compact older conversation history' },
    { name: 'reset', description: 'Retire this conversation and start fresh' },
    { name: 'clear', description: 'Clear conversation history' },
];

export const ChatCommandMenuDemo = memo(function ChatCommandMenuDemo() {
    const [highlightedIndex, setHighlightedIndex] = useState(0);

    return (
        <div className="w-max [&>div]:static [&>div]:m-0">
            <ChatCommandMenu
                heading="Commands"
                tip="Press Tab to select the highlighted command"
                commands={COMMANDS}
                highlightedIndex={highlightedIndex}
                onHover={setHighlightedIndex}
                onSelect={() => undefined}
            />
        </div>
    );
});
