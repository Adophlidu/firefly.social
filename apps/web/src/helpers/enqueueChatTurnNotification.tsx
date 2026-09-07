import type { SnackbarKey } from '@dimensiondev/ui/Snackbar';

import { ChatTurnSnackbar } from '#/components/ChatTurnSnackbar.js';
import { openSnackbar } from '#/controllers/openSnackbar.js';

const DURATION_MS = 8_000;

interface Params {
    sessionId: string;
    title: string;
    body: string;
}

/**
 * Raise the ChatGPT-style in-app card for a finished agent turn. One card per
 * session at a time (`key` + `preventDuplicate`); auto-dismisses.
 */
export function enqueueChatTurnNotification({ sessionId, title, body }: Params) {
    openSnackbar({
        message: title,
        options: {
            key: `chat-turn:${sessionId}`,
            preventDuplicate: true,
            autoHide: true,
            duration: DURATION_MS,
            content: (key: SnackbarKey) => (
                <ChatTurnSnackbar id={key} sessionId={sessionId} title={title} body={body} />
            ),
        },
    });
}
