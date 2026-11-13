import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';

const COMPACT_COMMAND_ID_PREFIX = 'command:compact:';

/** Keyed by the compaction's `changeId` (its `context.settled`), so a replay projects the same row. */
export function compactCommandMessageId(changeId: string): string {
    return `${COMPACT_COMMAND_ID_PREFIX}${changeId}`;
}

/** Stands in until the compaction's `context.settled` reaches the open stream (or a reload). */
export function localCompactCommandMessageId(): string {
    return `${COMPACT_COMMAND_ID_PREFIX}local:${Date.now()}`;
}

/** The `/compact` the person ran, shown as a user turn that keeps the thread above it. */
export function createCompactCommandMessage(id: string, status?: 'complete'): ChatMessage {
    return {
        id,
        role: 'user',
        parts: [{ type: 'text', text: '/compact' }],
        ...(status ? { metadata: { status } } : {}),
    };
}

export function isCompactCommandMessage(message: ChatMessage): boolean {
    return message.id.startsWith(COMPACT_COMMAND_ID_PREFIX);
}
