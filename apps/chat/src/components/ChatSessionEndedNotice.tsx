'use client';

import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@dimensiondev/ui/Alert';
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
        <Alert className={className}>
            <AlertCircleIcon />
            <AlertTitle>
                <Trans>This conversation has ended</Trans>
            </AlertTitle>
            <AlertDescription>
                <Trans>It can't take new messages. Start a new chat to continue.</Trans>
            </AlertDescription>
            <AlertAction>
                <ActionButton size="sm" onClick={onNewChat}>
                    <Trans>New chat</Trans>
                </ActionButton>
            </AlertAction>
        </Alert>
    );
});
