import { type EveMessage, type EveMessageData, isCurrentTurnBoundaryEvent, type MessageStreamEvent } from 'eve/client';

import type { ChatSessionHistory } from '#/lib/api.js';
import { createChatReducer } from '#/lib/chatReducer.js';

const chatReducer = createChatReducer();

function eventId(event: MessageStreamEvent): string | undefined {
    return event.meta.id;
}

/**
 * History that still has an unanswered HITL prompt. `useEveAgent.send()` is
 * how the user answers, so a follow-on stream would race that send and lock
 * the composer.
 */
function hasPendingApproval(messages: readonly EveMessage[]): boolean {
    return messages.some((message) =>
        message.parts.some((part) => part.type === 'dynamic-tool' && part.state === 'approval-requested'),
    );
}

export function foldChatEvents(
    events: readonly MessageStreamEvent[],
    start: EveMessageData = chatReducer.initial(),
): EveMessageData {
    return events.reduce((data, event) => chatReducer.reduce(data, event), start);
}

/**
 * True when durable history ends mid-turn and the client should attach to the
 * live session stream. Idle sessions end on a turn boundary; parked HITL
 * prompts are answered through `send()`, not a follower.
 */
export function shouldResumeInFlightTurn(events: readonly MessageStreamEvent[]): boolean {
    const last = events.at(-1);
    if (!last) return false;
    if (isCurrentTurnBoundaryEvent(last)) return false;
    if (last.type === 'input.requested') return false;
    return !hasPendingApproval(foldChatEvents(events).messages);
}

export function appendStreamEvents(
    existing: readonly MessageStreamEvent[],
    extra: readonly MessageStreamEvent[],
): MessageStreamEvent[] {
    const seen = new Set<string>();
    const events: MessageStreamEvent[] = [];
    for (const event of [...existing, ...extra]) {
        const id = eventId(event);
        if (id) {
            if (seen.has(id)) continue;
            seen.add(id);
        }
        events.push(event);
    }

    return events;
}

export function applyNewStreamEvents(
    data: EveMessageData,
    existing: readonly MessageStreamEvent[],
    extra: readonly MessageStreamEvent[],
): EveMessageData {
    const seen = new Set<string>();
    for (const event of existing) {
        const id = eventId(event);
        if (id) seen.add(id);
    }

    let next = data;
    for (const event of extra) {
        const id = eventId(event);
        if (id) {
            if (seen.has(id)) continue;
            seen.add(id);
        }
        next = chatReducer.reduce(next, event);
    }

    return next;
}

export function continuationTokenFromEvents(events: readonly MessageStreamEvent[]): string | undefined {
    for (let index = events.length - 1; index >= 0; index -= 1) {
        const event = events[index];
        if (event.type === 'session.waiting') return event.data.continuationToken;
    }

    return undefined;
}

export function withResumedEvents(
    history: ChatSessionHistory,
    extra: readonly MessageStreamEvent[],
): ChatSessionHistory {
    const events = appendStreamEvents(history.events, extra);
    const continuationToken = continuationTokenFromEvents(extra) ?? history.session.continuationToken;
    return {
        events,
        session: { ...history.session, continuationToken },
    };
}

export async function consumeUntilTurnBoundary(
    stream: AsyncIterable<MessageStreamEvent>,
    onEvent: (event: MessageStreamEvent) => void,
): Promise<'settled' | 'ended'> {
    for await (const event of stream) {
        onEvent(event);
        if (isCurrentTurnBoundaryEvent(event)) return 'settled';
    }

    return 'ended';
}

/**
 * One event from a tail-relative `startIndex: -1` stream. Callers must break
 * (this helper returns) — those attachments do not advance the stored cursor.
 */
export async function readLatestStreamEvent(
    stream: AsyncIterable<MessageStreamEvent>,
): Promise<MessageStreamEvent | undefined> {
    const iterator = stream[Symbol.asyncIterator]();
    try {
        const first = await iterator.next();
        return first.done === true ? undefined : first.value;
    } finally {
        await iterator.return?.();
    }
}

export function eventsAfterPrefix(
    prefix: readonly MessageStreamEvent[],
    next: readonly MessageStreamEvent[],
): MessageStreamEvent[] {
    const seen = new Set<string>();
    for (const event of prefix) {
        const id = eventId(event);
        if (id) seen.add(id);
    }

    return next.filter((event) => {
        const id = eventId(event);
        return !id || !seen.has(id);
    });
}

/**
 * Suffix to apply when a tail probe found a turn boundary the history prefix
 * does not yet include. Prefer the server-side bounded history read; always
 * keep the probed boundary so a lagging read-model still settles the turn.
 */
export function catchUpCompletedTurnEvents(
    prefix: readonly MessageStreamEvent[],
    fresh: readonly MessageStreamEvent[],
    latest: MessageStreamEvent,
): MessageStreamEvent[] {
    const extra = eventsAfterPrefix(prefix, fresh);
    const latestId = eventId(latest);
    if (!latestId || extra.some((event) => eventId(event) === latestId)) return extra;
    return [...extra, latest];
}
