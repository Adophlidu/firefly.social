import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import {
    type MinimalActivity,
    minimalWindowPart,
    projectMinimalMessage,
    resolveMinimalActivity,
} from '@dimensiondev/ui/minimalActivity';
import type { AgentTurnStatus } from '@dimensiondev/ui/turnActivity';
import type { EveMessage } from 'eve/client';

import { resolveThinkingPlacementAfterClear } from '#/lib/clearCommand.js';

export interface MinimalActivityPlacement {
    readonly kind: MinimalActivity;
    /** Insert the indicator after this message. */
    readonly afterIndex: number;
}

/** The thread as the minimal display renders it: assistant rows without reasoning or background tool calls. */
export function projectMinimalThread(messages: readonly EveMessage[]): EveMessage[] {
    return messages.map((message) =>
        message.role === 'assistant'
            ? (projectMinimalMessage(message as ChatMessage) as unknown as EveMessage)
            : message,
    );
}

/**
 * The one indicator the minimal display shows for the generating turn: a breathing dot while the
 * model starts, before the reply row has its one-line window. `null` while that window shows a
 * call, once reply text streams, while a card waits on the user, and when the turn is settled.
 */
export function resolveMinimalActivityPlacement(
    status: AgentTurnStatus,
    messages: readonly EveMessage[],
): MinimalActivityPlacement | null {
    const placement = resolveThinkingPlacementAfterClear(status, projectMinimalThread(messages));

    if (status === 'streaming') {
        for (let index = messages.length - 1; index >= 0; index -= 1) {
            const message = messages[index] as ChatMessage;
            // An older row left `streaming` by a stop belongs to a finished turn.
            if (message.role === 'user' && !message.metadata?.queued) break;
            if (message.role !== 'assistant' || message.metadata?.status !== 'streaming') continue;
            const kind = minimalWindowPart(message) ? null : resolveMinimalActivity(message);
            return kind ? { kind, afterIndex: placement?.afterIndex ?? index } : null;
        }
    }

    return placement ? { kind: 'thinking', afterIndex: placement.afterIndex } : null;
}
