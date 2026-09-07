'use client';

import { useRouter } from '@bprogress/next';
import { ChatNotificationCard } from '@dimensiondev/ui/ChatNotificationCard';
import { useSnackbar } from '@dimensiondev/ui/Snackbar';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { Image } from '#/components/Image.js';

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
            icon={
                <Image
                    src="/image/simple-firefly-logo.png"
                    alt=""
                    width={28}
                    height={28}
                    fallback="avatar"
                    className="size-7 rounded-lg"
                />
            }
            onOpen={() => {
                router.push(`/chat/${sessionId}`);
                closeSnackbar(id);
            }}
            onClose={() => closeSnackbar(id)}
        />
    );
});
