'use client';

import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { SendIcon } from '@dimensiondev/icons/SendIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { ChatReadOnlyTip } from '@dimensiondev/ui/ChatReadOnlyTip';
import { memo } from 'react';

export const ChatReadOnlyTipDemo = memo(function ChatReadOnlyTipDemo() {
    return (
        <div className="flex w-full max-w-2xl flex-col gap-4">
            <ChatReadOnlyTip icon={<ArchiveIcon width={20} height={20} className="text-second" />}>
                This conversation is archived.
            </ChatReadOnlyTip>
            <ChatReadOnlyTip icon={<SendIcon width={20} height={20} className="text-second" />}>
                This conversation is from Telegram. Continue it in Telegram.
            </ChatReadOnlyTip>
            <ChatReadOnlyTip icon={<ShareIcon width={20} height={20} className="text-second" />}>
                This is a shared copy. You can view it, but you can’t reply.
            </ChatReadOnlyTip>
        </div>
    );
});
