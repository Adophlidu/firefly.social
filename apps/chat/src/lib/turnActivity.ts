import { ClientError, type EveMessage, type EveMessagePart } from 'eve/client';

export type AgentTurnStatus = 'error' | 'ready' | 'streaming' | 'submitted';

export type StreamFailure = { kind: 'error'; detail: string } | { kind: 'interrupted' };

function isRunningTool(part: EveMessagePart): boolean {
    return part.type === 'dynamic-tool' && (part.state === 'input-streaming' || part.state === 'input-available');
}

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

/**
 * True when some part is itself animating or waiting — a streaming reply
 * (reasoning or text, even before the first token), an in-flight tool, a
 * HITL prompt, or an auth challenge. Settled tool cards do not count: the
 * model may still be thinking about the next step with no new tokens yet.
 */
export function hasActiveProgress(message: EveMessage): boolean {
    return message.parts.some((part) => {
        if (part.type === 'text' || part.type === 'reasoning') return part.state === 'streaming';
        if (isRunningTool(part)) return true;
        if (part.type === 'dynamic-tool' && part.state === 'approval-requested') return true;
        return part.type === 'authorization' && part.state === 'required';
    });
}

export type ThinkingActivity = { kind: 'starting' } | { kind: 'thinking' };

function isTurnSettled(message: EveMessage): boolean {
    const status = message.metadata?.status;
    return status === 'complete' || status === 'failed';
}

/**
 * True when the latest step already has a finished reasoning/text part after
 * the last tool. The store can stay `streaming` for a beat after those parts
 * flip to `done`; the reply is on screen, so the thinking row must not come
 * back.
 */
function hasSettledReplyAfterLastTool(message: EveMessage): boolean {
    let lastToolIndex = -1;
    for (const [index, part] of message.parts.entries()) {
        if (part.type === 'dynamic-tool' || part.type === 'authorization') lastToolIndex = index;
    }

    return message.parts.some((part, index) => {
        if (index <= lastToolIndex) return false;
        return (part.type === 'text' || part.type === 'reasoning') && part.state !== 'streaming';
    });
}

/**
 * What the thinking row should say. `null` means hide it — a tool is running
 * or tokens are already on screen.
 */
export function resolveThinkingActivity(
    status: AgentTurnStatus,
    lastMessage: EveMessage | undefined,
): ThinkingActivity | null {
    if (status === 'submitted') return { kind: 'starting' };
    if (status !== 'streaming') return null;
    if (lastMessage?.role !== 'assistant') return { kind: 'thinking' };
    if (isTurnSettled(lastMessage)) return null;
    if (!hasVisibleContent(lastMessage)) return { kind: 'thinking' };
    if (hasActiveProgress(lastMessage)) return null;
    if (hasSettledReplyAfterLastTool(lastMessage)) return null;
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
