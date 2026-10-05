import type { ChatSessionRow } from '#/lib/api.js';

/**
 * Threads the agent received through the Telegram gateway. Replies to them
 * only reach Telegram from Telegram, so the web shows them read-only.
 */
export function isTelegramSession(session: Pick<ChatSessionRow, 'channel'> | null | undefined): boolean {
    return session?.channel === 'telegram';
}
