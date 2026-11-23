'use client';

import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

interface ChatSessionEndedNoticeProps {
    /** Does what the header's New chat does. */
    onNewChat: () => void;
    className?: string;
}

/**
 * Shown under a thread whose eve session can no longer take messages, e.g.
 * one recorded before an eve upgrade. The thread stays readable; anything the
 * person typed stays in the composer so they can copy it into a new chat.
 */
export const ChatSessionEndedNotice = memo(function ChatSessionEndedNotice({
    onNewChat,
    className,
}: ChatSessionEndedNoticeProps) {
    return (
        <div
            role="alert"
            className={cn(
                'flex w-full flex-col items-center gap-2 rounded-xl border border-line px-4 py-3 text-center text-caption text-second',
                className,
            )}
        >
            <p className="flex items-center gap-1.5">
                <AlertCircleIcon width={16} height={16} className="shrink-0" aria-hidden />
                <Trans>This conversation has ended and can't take new messages. Start a new chat to continue.</Trans>
            </p>
            <ActionButton size="sm" onClick={onNewChat}>
                <Trans>New chat</Trans>
            </ActionButton>
        </div>
    );
});
