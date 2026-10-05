import type { EveMessage, MessageStreamEvent } from 'eve/client';

const COMPACT_COMMAND_ID_PREFIX = 'command:compact:';

type CompactionCompletedEvent = Extract<MessageStreamEvent, { type: 'compaction.completed' }>;

/** Keyed by the event like eve's message ids, so a replay projects the same row. */
export function compactCommandMessageId(event: CompactionCompletedEvent): string {
    const eventId = event.meta.id ?? `${event.data.turnId}:${event.data.sequence}`;
    return `${COMPACT_COMMAND_ID_PREFIX}${eventId}`;
}

/** Stands in until `compaction.completed` reaches the open stream (or a reload). */
export function localCompactCommandMessageId(): string {
    return `${COMPACT_COMMAND_ID_PREFIX}local:${Date.now()}`;
}

/** The `/compact` the person ran, shown as a user turn that keeps the thread above it. */
export function createCompactCommandMessage(id: string, status?: 'complete'): EveMessage {
    return {
        id,
        role: 'user',
        parts: [{ type: 'text', text: '/compact' }],
        ...(status ? { metadata: { status } } : {}),
    };
}

export function isCompactCommandMessage(message: EveMessage): boolean {
    return message.id.startsWith(COMPACT_COMMAND_ID_PREFIX);
}
