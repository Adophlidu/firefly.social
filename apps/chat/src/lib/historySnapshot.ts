import type { MessageFeedback } from '@dimensiondev/ui/MessageActions';
import type { SessionStreamEvent } from 'eve/client';

import type { ChatSessionHistory, ChatSessionRow } from '#/lib/api.js';

export interface HistorySnapshotInput {
    readonly sessionId: string;
    /** The freshest `/history` this chat mounted with, if any. A brand-new chat has none. */
    readonly base: ChatSessionHistory | null;
    readonly events: readonly SessionStreamEvent[];
    readonly streamIndex: number;
    /** Turns a regenerate replaced in this mount; `/history` drops them too. */
    readonly supersededTurnIds: ReadonlySet<string>;
    readonly feedback: Readonly<Record<string, MessageFeedback>>;
    readonly isArchived: boolean;
    readonly isBookmarked: boolean;
    readonly modelId: string | null;
    readonly now: string;
}

type EventData = Record<string, unknown>;

function str(value: unknown): string | undefined {
    return typeof value === 'string' ? value : undefined;
}

function dataOf(event: SessionStreamEvent): EventData {
    const data: unknown = event.data;
    return typeof data === 'object' && data !== null ? (data as EventData) : {};
}

/**
 * Which turn each event belongs to, or `undefined` for session-level events.
 * Mirrors firefly_agent's `turnResolver` (agent/lib/streamEvents.ts), so the
 * cached snapshot equals what `/history` answers: a delivery is placed through
 * its `delivery.consumed`, runs and calls through the run or call that opened
 * them, and scope-less deltas through their `partId`.
 */
function turnResolver(events: readonly SessionStreamEvent[]): (event: SessionStreamEvent) => string | undefined {
    const deliveryTurn = new Map<string, string>();
    const runTurn = new Map<string, string>();
    const callTurn = new Map<string, string>();
    const partTurn = new Map<string, string>();

    for (const event of events) {
        const data = dataOf(event);
        const owner = typeof data.owner === 'object' && data.owner !== null ? (data.owner as EventData) : undefined;
        if (event.type === 'delivery.consumed') {
            const deliveryId = str(data.deliveryId);
            const turnId = str(data.turnId) ?? event.scope?.turnId;
            if (deliveryId && turnId) deliveryTurn.set(deliveryId, turnId);
        } else if (event.type === 'model.requested') {
            const runId = str(data.runId);
            const turnId = str(owner?.turnId) ?? event.scope?.turnId;
            if (runId && turnId) runTurn.set(runId, turnId);
        } else if (event.type === 'call.requested') {
            const callId = str(data.callId);
            const turnId =
                event.scope?.turnId ??
                str(owner?.turnId) ??
                runTurn.get(str(owner?.runId) ?? '') ??
                callTurn.get(str(owner?.callId) ?? '');
            if (callId && turnId) callTurn.set(callId, turnId);
        }

        const partId = str(data.partId);
        if (partId && !partTurn.has(partId)) {
            const turnId = event.scope?.turnId ?? runTurn.get(event.scope?.runId ?? str(data.runId) ?? '');
            if (turnId) partTurn.set(partId, turnId);
        }
    }

    return (event) => {
        const data = dataOf(event);
        return (
            event.scope?.turnId ??
            str(data.turnId) ??
            deliveryTurn.get(str(data.deliveryId) ?? '') ??
            runTurn.get(event.scope?.runId ?? str(data.runId) ?? '') ??
            callTurn.get(str(data.callId) ?? '') ??
            partTurn.get(str(data.partId) ?? '')
        );
    };
}

/**
 * Drops every event of a superseded turn and repairs the rest so eve's client
 * reads it, exactly as firefly_agent's `dropSupersededTurns` / `editEvents` do
 * for `/history`:
 *
 * - a kept `turn.started` that follows a dropped turn follows that turn's
 *   nearest kept ancestor, so the conversation chain skips it;
 * - when the last event of a stored line is dropped, the last kept event of
 *   that line ends it (`endOfLine: true`, plus the dropped event's `meta.next`);
 * - when whole lines at the end are dropped, the last kept event's
 *   `meta.next` covers them, so the next read starts after them.
 */
function withoutTurns(
    events: readonly SessionStreamEvent[],
    removedTurns: ReadonlySet<string>,
): readonly SessionStreamEvent[] {
    const turnOf = turnResolver(events);
    const follows = new Map<string, string | null>();
    const lastOfLine = new Map<number, SessionStreamEvent>();
    let tail = 0;
    for (const event of events) {
        if (event.type === 'turn.started') follows.set(event.data.turnId, event.data.follows ?? null);
        const line = event.meta.position.line;
        lastOfLine.set(line, event);
        tail = Math.max(tail, event.meta.next ?? line + 1);
    }

    const keptAncestor = (turnId: string | null): string | null => {
        const seen = new Set<string>();
        let current = turnId;
        while (current !== null && removedTurns.has(current) && !seen.has(current)) {
            seen.add(current);
            current = follows.get(current) ?? null;
        }

        return current;
    };

    const out: SessionStreamEvent[] = [];
    for (const event of events) {
        const turnId = turnOf(event);
        if (turnId !== undefined && removedTurns.has(turnId)) continue;
        if (event.type === 'turn.started' && event.data.follows !== null && removedTurns.has(event.data.follows)) {
            out.push({ ...event, data: { ...event.data, follows: keptAncestor(event.data.follows) } });
        } else {
            out.push(event);
        }
    }

    // Close lines whose original last event was dropped.
    for (let index = 0; index < out.length; index += 1) {
        const event = out[index]!;
        const line = event.meta.position.line;
        if (out[index + 1]?.meta.position.line === line) continue;
        const original = lastOfLine.get(line);
        if (!original || original.meta.position.index === event.meta.position.index) continue;
        const { endOfLine: _open, next: _next, ...meta } = event.meta;
        out[index] = {
            ...event,
            meta: {
                ...meta,
                endOfLine: true,
                ...(original.meta.next === undefined ? {} : { next: original.meta.next }),
            },
        } as SessionStreamEvent;
    }

    // Cover trailing lines that were dropped whole.
    const last = out.at(-1);
    if (last && (last.meta.next ?? last.meta.position.line + 1) < tail) {
        out[out.length - 1] = { ...last, meta: { ...last.meta, endOfLine: true, next: tail } } as SessionStreamEvent;
    }

    return out;
}

/**
 * What `/history` would answer right now, built from the live stream, so a
 * reopen paints the latest turn from the cache.
 */
export function buildHistorySnapshot(input: HistorySnapshotInput): ChatSessionHistory {
    const visible = input.supersededTurnIds.size ? withoutTurns(input.events, input.supersededTurnIds) : input.events;

    const session: ChatSessionRow = {
        ...(input.base?.session ?? {
            sessionId: input.sessionId,
            channel: null,
            title: null,
            isPinned: false,
            pinnedAt: null,
            archivedAt: null,
            bookmarkedAt: null,
            createdAt: input.now,
            modelId: input.modelId,
        }),
        isArchived: input.isArchived,
        isBookmarked: input.isBookmarked,
        updatedAt: input.now,
    };

    return {
        session,
        events: [...visible],
        streamIndex: input.streamIndex,
        feedback: input.feedback,
        ...(input.base?.feedbackComments ? { feedbackComments: input.base.feedbackComments } : {}),
    };
}
