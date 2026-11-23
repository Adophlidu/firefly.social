import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { getMessageText } from '@dimensiondev/ui/userMessageText';

import { isSessionCommandMessage } from '#/lib/clearCommand.js';

/** How far ↑ in the composer reaches back through the thread's own questions. */
const MAX_INPUT_HISTORY = 50;

/**
 * What the person typed in this thread, newest first, for ↑/↓ recall in the composer.
 * Skips `/clear` and `/compact`, turns without typed text (a card, a quote or files alone)
 * and a repeat of the entry just after it.
 */
export function getInputHistory(messages: readonly ChatMessage[], limit = MAX_INPUT_HISTORY): string[] {
    const history: string[] = [];
    for (let i = messages.length - 1; i >= 0 && history.length < limit; i -= 1) {
        const message = messages[i];
        if (message.role !== 'user' || isSessionCommandMessage(message)) continue;
        const text = getMessageText(message).trim();
        if (!text || text === history.at(-1)) continue;
        history.push(text);
    }

    return history;
}
