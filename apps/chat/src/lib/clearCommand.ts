import { type AgentTurnStatus, resolveThinkingPlacement, type ThinkingPlacement } from '@dimensiondev/ui/turnActivity';
import type { EveMessage, MessageStreamEvent } from 'eve/client';

const CLEAR_COMMAND_ID_PREFIX = 'command:clear:';

type ContextClearedEvent = Extract<MessageStreamEvent, { type: 'context.cleared' }>;

/** Keyed by the event like eve's message ids, so a replay projects the same row. */
export function clearCommandMessageId(event: ContextClearedEvent): string {
    const eventId = event.meta.id ?? `${event.data.turnId}:${event.data.sequence}`;
    return `${CLEAR_COMMAND_ID_PREFIX}${eventId}`;
}

/** Stands in until `context.cleared` reaches the open stream (or a reload). */
export function localClearCommandMessageId(): string {
    return `${CLEAR_COMMAND_ID_PREFIX}local:${Date.now()}`;
}

/** The `/clear` the person ran, shown as the user turn that opens the cleared thread. */
export function createClearCommandMessage(id: string, status?: 'complete'): EveMessage {
    return {
        id,
        role: 'user',
        parts: [{ type: 'text', text: '/clear' }],
        ...(status ? { metadata: { status } } : {}),
    };
}

export function isClearCommandMessage(message: EveMessage): boolean {
    return message.id.startsWith(CLEAR_COMMAND_ID_PREFIX);
}

/**
 * The `/clear` row opening the thread never gets a reply, so it must not
 * anchor the thinking indicator: place it within the turns that follow.
 */
export function resolveThinkingPlacementAfterClear(
    status: AgentTurnStatus,
    messages: readonly EveMessage[],
): ThinkingPlacement | null {
    const first = messages[0];
    if (!first || !isClearCommandMessage(first)) return resolveThinkingPlacement(status, messages);
    const placement = resolveThinkingPlacement(status, messages.slice(1));
    return placement && { ...placement, afterIndex: placement.afterIndex + 1 };
}
