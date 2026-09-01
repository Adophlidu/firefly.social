'use client';

import { ChatHistoryDropdown } from '@dimensiondev/ui/ChatHistoryDropdown';
import { EllipsisHorizontalIcon } from '@heroicons/react/24/outline';
import { memo } from 'react';

function noop() {
    return;
}

export const ChatHistoryDropdownDemo = memo(function ChatHistoryDropdownDemo() {
    // The menu is `absolute top-full right-0`. Keep the relative origin as small
    // as the trigger, and reserve room below on a non-relative wrapper so height
    // on the positioning parent cannot push the menu outside the preview card.
    return (
        <div className="flex w-full max-w-xs justify-end pb-32">
            <div className="relative">
                <span className="inline-flex rounded-full p-1">
                    <EllipsisHorizontalIcon width={20} height={20} className="text-second" />
                </span>
                <ChatHistoryDropdown onRename={noop} onArchive={noop} onDelete={noop} />
            </div>
        </div>
    );
});
