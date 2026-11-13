import { type AgentTurnStatus, resolveThinkingPlacement, type ThinkingPlacement } from '@dimensiondev/ui/turnActivity';
import type { EveMessage, MessageStreamEvent } from 'eve/client';

import { isCompactCommandMessage } from '#/lib/compactCommand.js';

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

export function isSessionCommandMessage(message: EveMessage): boolean {
    return isClearCommandMessage(message) || isCompactCommandMessage(message);
}

/**
 * `/clear` and `/compact` never get a reply, so they must not anchor the
 * thinking indicator. While the next send has no row yet, pin it under the
 * trailing command instead of the turn above it.
 */
export function resolveThinkingPlacementAfterClear(
    status: AgentTurnStatus,
    messages: readonly EveMessage[],
): ThinkingPlacement | null {
    if (!messages.some(isSessionCommandMessage)) return resolveThinkingPlacement(status, messages);

    const turns: EveMessage[] = [];
    const indexes: number[] = [];
    messages.forEach((message, index) => {
        if (isSessionCommandMessage(message)) return;
        turns.push(message);
        indexes.push(index);
    });

    const placement = resolveThinkingPlacement(status, turns);
    if (!placement) return null;

    const mapped = indexes[placement.afterIndex];
    if (mapped === undefined) return { ...placement, afterIndex: messages.length - 1 };
    const followedOnlyByCommands = messages.slice(mapped + 1).every(isSessionCommandMessage);
    return { ...placement, afterIndex: followedOnlyByCommands ? messages.length - 1 : mapped };
}
