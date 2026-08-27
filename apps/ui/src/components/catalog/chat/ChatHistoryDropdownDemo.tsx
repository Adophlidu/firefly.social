'use client';

import { ChatHistoryDropdown } from '@dimensiondev/ui/ChatHistoryDropdown';
import { memo } from 'react';

function noop() {
    return;
}

export const ChatHistoryDropdownDemo = memo(function ChatHistoryDropdownDemo() {
    return (
        <div className="relative h-36 w-40">
            <ChatHistoryDropdown onRename={noop} onArchive={noop} onDelete={noop} />
        </div>
    );
});
