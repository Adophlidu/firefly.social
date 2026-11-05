import { hasVisibleText } from '#/chatToolTypes.js';

export { hasVisibleText };

/**
 * `resuming` is eve's bounded catch-up after a reload: the hook replays the
 * durable stream before deciding whether a turn is still running. Treat it
 * like an active turn for the composer, and like nothing at all for the
 * thinking indicator — a settled tail moves straight to `ready`.
 */
export type AgentTurnStatus = 'error' | 'ready' | 'resuming' | 'streaming' | 'submitted';

export type StreamFailure = { kind: 'error'; detail: string; code?: string } | { kind: 'interrupted' };

/** eve's code for a provider call that failed (an upstream error or a response the SDK could not parse). */
export const MODEL_CALL_FAILED = 'MODEL_CALL_FAILED';

/** Minimal message shape shared by live Eve rows and catalog fixtures. */
export interface TurnActivityMessage {
    readonly id: string;
    readonly role?: string;
    readonly parts: ReadonlyArray<{
        readonly type: string;
        readonly text?: string;
        readonly state?: string;
    }>;
    readonly metadata?: {
        readonly status?: string;
        readonly queued?: boolean;
    };
}

/** True when the message already has something the thread would render. */
export function hasVisibleContent(message: TurnActivityMessage | undefined): boolean {
    if (!message) return false;
    return message.parts.some(
        (part) =>
            (part.type === 'text' && hasVisibleText(part.text ?? '')) ||
            (part.type === 'reasoning' && hasVisibleText(part.text ?? '')) ||
            part.type === 'dynamic-tool' ||
            part.type === 'authorization',
    );
}

export type ThinkingActivity = { kind: 'starting' } | { kind: 'thinking' };

function isTurnSettled(message: TurnActivityMessage): boolean {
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
    lastMessage: TurnActivityMessage | undefined,
    isResuming = false,
    releasedMessageId?: string | null,
): boolean {
    if (isResuming || status === 'resuming' || status === 'submitted' || status === 'streaming') return true;
    if (lastMessage?.role !== 'assistant' || lastMessage.metadata?.status !== 'streaming') return false;
    return lastMessage.id !== releasedMessageId;
}

/**
 * What the thinking indicator should say. Shown for the pre-content wait
 * (`submitted`, or streaming with an empty assistant row) and the gap after
 * tools settle before the next step starts. Hidden once tokens, a running
 * tool, HITL, or a finished reply after the last tool are on screen. Lives
 * outside the message, so a finished turn never keeps it in history.
 */
export function resolveThinkingActivity(
    status: AgentTurnStatus,
    lastMessage: TurnActivityMessage | undefined,
): ThinkingActivity | null {
    if (status === 'submitted') return { kind: 'starting' };
    if (status !== 'streaming') return null;
    if (lastMessage?.role === 'assistant' && isTurnSettled(lastMessage)) return null;
    if (lastMessage?.role !== 'assistant' || !hasVisibleContent(lastMessage)) {
        return { kind: 'thinking' };
    }
    if (isWaitingAfterTools(lastMessage)) return { kind: 'thinking' };
    return null;
}

function isWaitingAfterTools(message: TurnActivityMessage): boolean {
    if (!message.parts.some((part) => part.type === 'dynamic-tool' || part.type === 'authorization')) {
        return false;
    }
    if (hasRenderedProgress(message)) return false;
    return !hasSettledReplyAfterLastTool(message);
}

function hasRenderedProgress(message: TurnActivityMessage): boolean {
    return message.parts.some((part) => {
        if (part.type === 'text' || part.type === 'reasoning') {
            return part.state === 'streaming' && hasVisibleText(part.text ?? '');
        }
        if (part.type === 'dynamic-tool') {
            return (
                part.state === 'input-streaming' ||
                part.state === 'input-available' ||
                part.state === 'approval-requested'
            );
        }
        return part.type === 'authorization' && part.state === 'required';
    });
}

function hasSettledReplyAfterLastTool(message: TurnActivityMessage): boolean {
    let lastToolIndex = -1;
    for (const [index, part] of message.parts.entries()) {
        if (part.type === 'dynamic-tool' || part.type === 'authorization') lastToolIndex = index;
    }

    return message.parts.some((part, index) => {
        if (index <= lastToolIndex) return false;
        return (
            (part.type === 'text' || part.type === 'reasoning') &&
            part.state !== 'streaming' &&
            hasVisibleText(part.text ?? '')
        );
    });
}

export function shouldShowThinking(status: AgentTurnStatus, lastMessage: TurnActivityMessage | undefined): boolean {
    return resolveThinkingActivity(status, lastMessage) !== null;
}

function isQueuedUser(message: TurnActivityMessage): boolean {
    return message.role === 'user' && message.metadata?.queued === true;
}

/**
 * The turn currently generating a reply. Later queued / consecutive user
 * rows sit after `afterIndex` and wait — they never get their own indicator.
 */
function resolveGeneratingTurn(messages: readonly TurnActivityMessage[]): {
    activityMessage: TurnActivityMessage | undefined;
    afterIndex: number;
} {
    for (let i = 0; i < messages.length; i += 1) {
        const message = messages[i];
        if (message.role !== 'user' || isQueuedUser(message)) continue;

        let assistant: TurnActivityMessage | undefined;
        let assistantIndex = -1;
        for (let j = i + 1; j < messages.length; j += 1) {
            if (messages[j].role === 'user') break;
            if (messages[j].role === 'assistant') {
                assistant = messages[j];
                assistantIndex = j;
            }
        }

        if (assistant && isTurnSettled(assistant)) continue;

        return {
            activityMessage: assistant ?? message,
            afterIndex: assistant && hasVisibleContent(assistant) ? assistantIndex : i,
        };
    }

    return {
        activityMessage: messages.at(-1),
        afterIndex: messages.length - 1,
    };
}

export interface ThinkingPlacement {
    readonly activity: ThinkingActivity;
    /** Insert the single thinking indicator after this message. */
    readonly afterIndex: number;
}

/**
 * One thinking indicator, pinned after the generating turn. Hidden for
 * follow-ups that arrived while that turn is still in flight; once it
 * settles, the indicator moves under the next waiting user row.
 */
export function resolveThinkingPlacement(
    status: AgentTurnStatus,
    messages: readonly TurnActivityMessage[],
): ThinkingPlacement | null {
    const { activityMessage, afterIndex } = resolveGeneratingTurn(messages);
    const activity = resolveThinkingActivity(status, activityMessage);
    if (!activity) return null;
    return { activity, afterIndex };
}

function httpClientError(error: Error): { status: number; body: string } | null {
    const candidate = error as Error & { status?: unknown; body?: unknown };
    if (typeof candidate.status !== 'number' || typeof candidate.body !== 'string') return null;
    return { status: candidate.status, body: candidate.body };
}

/** HTTP status, server body, and error name — enough to debug a failed turn. */
export function formatStreamErrorDetail(error: Error): string {
    const http = httpClientError(error);
    if (http) {
        const body = http.body.trim();
        const summary = body && body !== error.message ? body : error.message.trim();
        return summary ? `HTTP ${http.status}: ${summary}` : `HTTP ${http.status}`;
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
    lastMessage: TurnActivityMessage | undefined,
): StreamFailure | null {
    if (status === 'submitted' || status === 'streaming') return null;
    if (error) {
        const code = error.name.trim();
        return {
            kind: 'error',
            detail: formatStreamErrorDetail(error),
            ...(code && code !== 'Error' ? { code } : {}),
        };
    }
    if (
        lastMessage?.role === 'assistant' &&
        lastMessage.metadata?.status === 'streaming' &&
        !isAwaitingUser(lastMessage)
    ) {
        return { kind: 'interrupted' };
    }
    return null;
}

/** A turn parked on an approval or authorization card stays `streaming` on purpose. */
function isAwaitingUser(message: TurnActivityMessage): boolean {
    return message.parts.some(
        (part) =>
            (part.type === 'dynamic-tool' && part.state === 'approval-requested') ||
            (part.type === 'authorization' && part.state === 'required'),
    );
}
