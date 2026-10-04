'use client';

import { useRouter } from '@bprogress/next';
import FireflyLogo from '@dimensiondev/assets/firefly.logo.svg';
import { ChatNotificationCard } from '@dimensiondev/ui/ChatNotificationCard';
import { useSnackbar } from '@dimensiondev/ui/Snackbar';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

interface ChatTurnSnackbarProps {
    id: string;
    sessionId: string;
    /** Conversation name, shown as the card title. */
    title: string;
    /** One-line preview of the assistant reply. */
    body: string;
}

/**
 * Host-side wiring for {@link ChatNotificationCard}: opens the thread on click
 * and dismisses the snackbar.
 */
export const ChatTurnSnackbar = memo(function ChatTurnSnackbar({ id, sessionId, title, body }: ChatTurnSnackbarProps) {
    const router = useRouter();
    const { t } = useLingui();
    const { closeSnackbar } = useSnackbar();

    return (
        <ChatNotificationCard
            title={title}
            body={body}
            dismissLabel={t`Close`}
            icon={<FireflyLogo width={28} height={28} />}
            onOpen={() => {
                router.push(`/chat/${sessionId}`);
                closeSnackbar(id);
            }}
            onClose={() => closeSnackbar(id)}
        />
    );
});
