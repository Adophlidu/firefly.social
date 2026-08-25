import { ClientError, type EveMessage } from 'eve/client';

export type AgentTurnStatus = 'error' | 'ready' | 'streaming' | 'submitted';

export type StreamFailure = { kind: 'error'; detail: string } | { kind: 'interrupted' };

/** True when markdown would render visible copy, not just an empty wrapper. */
export function hasVisibleText(text: string): boolean {
    return text.trim().length > 0;
}

/** True when the message already has something the thread would render. */
export function hasVisibleContent(message: EveMessage | undefined): boolean {
    if (!message) return false;
    return message.parts.some(
        (part) =>
            (part.type === 'text' && hasVisibleText(part.text)) ||
            (part.type === 'reasoning' && hasVisibleText(part.text)) ||
            part.type === 'dynamic-tool' ||
            part.type === 'authorization',
    );
}

export type ThinkingActivity = { kind: 'starting' } | { kind: 'thinking' };

function isTurnSettled(message: EveMessage): boolean {
    const status = message.metadata?.status;
    return status === 'complete' || status === 'failed';
}

/**
 * Composer send is locked while a turn is in flight. `releasedMessageId` is
 * the last assistant row the user stopped — needed when that row stays
 * `streaming` after the client store has already gone idle.
 */
export function isComposerSendBlocked(
    status: AgentTurnStatus,
    lastMessage: EveMessage | undefined,
    isResuming = false,
    releasedMessageId?: string | null,
): boolean {
    if (isResuming || status === 'submitted' || status === 'streaming') return true;
    if (lastMessage?.role !== 'assistant' || lastMessage.metadata?.status !== 'streaming') return false;
    return lastMessage.id !== releasedMessageId;
}

/**
 * What the thinking row should say. Only the pre-content wait — submitted, or
 * streaming with an empty assistant row. Once a tool, reasoning, or reply is
 * on screen the row stays hidden, including the gap between tool rounds.
 */
export function resolveThinkingActivity(
    status: AgentTurnStatus,
    lastMessage: EveMessage | undefined,
): ThinkingActivity | null {
    if (status === 'submitted') return { kind: 'starting' };
    if (status !== 'streaming') return null;
    if (lastMessage?.role === 'assistant' && (isTurnSettled(lastMessage) || hasVisibleContent(lastMessage))) {
        return null;
    }
    return { kind: 'thinking' };
}

export function shouldShowThinking(status: AgentTurnStatus, lastMessage: EveMessage | undefined): boolean {
    return resolveThinkingActivity(status, lastMessage) !== null;
}

/** HTTP status, server body, and error name — enough to debug a failed turn. */
export function formatStreamErrorDetail(error: Error): string {
    if (error instanceof ClientError) {
        const body = error.body.trim();
        const summary = body && body !== error.message ? body : error.message.trim();
        return summary ? `HTTP ${error.status}: ${summary}` : `HTTP ${error.status}`;
    }

    const name = error.name.trim();
    const message = error.message.trim();
    if (name && name !== 'Error' && message) return `${name}: ${message}`;
    return message || name || 'Unknown error';
}

/**
 * A terminal failure to pin under the thread. In-flight turns (`submitted` /
 * `streaming`) suppress this so a stale resume error cannot cover the live
 * thinking indicator. A silent drop is an assistant message still marked
 * `streaming` after the client store has gone idle.
 */
export function resolveStreamFailure(
    status: AgentTurnStatus,
    error: Error | undefined,
    lastMessage: EveMessage | undefined,
): StreamFailure | null {
    if (status === 'submitted' || status === 'streaming') return null;
    if (error) return { kind: 'error', detail: formatStreamErrorDetail(error) };
    if (lastMessage?.role === 'assistant' && lastMessage.metadata?.status === 'streaming') {
        return { kind: 'interrupted' };
    }
    return null;
}
