'use client';

import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { SendIcon } from '@dimensiondev/icons/SendIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { ChatReadOnlyTip } from '@dimensiondev/ui/ChatReadOnlyTip';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { memo, useState } from 'react';

interface ChatReadOnlyTipDemoProps {
    /** The usage reminders above the composer instead of the read-only tips. */
    usage?: boolean;
}

const UsageReminderDemo = memo(function UsageReminderDemo() {
    const [dismissed, setDismissed] = useState(false);

    return (
        <div className="flex w-full max-w-2xl flex-col items-center gap-4">
            <ChatReadOnlyTip tone="warn">
                You&apos;ve used 85% of your usage limit.{' '}
                <button type="button" className="text-highlight hover:underline">
                    Redeem a code
                </button>{' '}
                to claim more.
            </ChatReadOnlyTip>
            {dismissed ? (
                <button
                    type="button"
                    className="text-caption text-highlight hover:underline"
                    onClick={() => setDismissed(false)}
                >
                    Show the critical reminder again
                </button>
            ) : (
                <ChatReadOnlyTip
                    tone="warn"
                    action={
                        <IconButton icon={CloseIcon} size="sm" label="Dismiss" onClick={() => setDismissed(true)} />
                    }
                >
                    Only 120 credits left.{' '}
                    <button type="button" className="text-highlight hover:underline">
                        Redeem a code
                    </button>{' '}
                    to keep chatting.
                </ChatReadOnlyTip>
            )}
        </div>
    );
});

export const ChatReadOnlyTipDemo = memo(function ChatReadOnlyTipDemo({ usage = false }: ChatReadOnlyTipDemoProps) {
    if (usage) return <UsageReminderDemo />;

    return (
        <div className="flex w-full max-w-2xl flex-col items-center gap-4">
            <ChatReadOnlyTip icon={<ArchiveIcon width={16} height={16} className="text-second" />}>
                This conversation is archived.
            </ChatReadOnlyTip>
            <ChatReadOnlyTip icon={<SendIcon width={16} height={16} className="text-second" />}>
                This conversation is from Telegram. Continue it in Telegram.
            </ChatReadOnlyTip>
            <ChatReadOnlyTip icon={<ShareIcon width={16} height={16} className="text-second" />}>
                This is a shared copy. You can view it, but you can’t reply.
            </ChatReadOnlyTip>
        </div>
    );
});
