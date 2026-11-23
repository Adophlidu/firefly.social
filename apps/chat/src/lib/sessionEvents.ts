import type { ChatMessage, ChatStreamEvent } from '@dimensiondev/ui/chatToolTypes';
import type { AgentTurnStatus } from '@dimensiondev/ui/turnActivity';
import { SessionStore, type SessionStreamEvent } from 'eve/client';
import { activeTurn, emptySessionView, foldEvents, type Interaction, type SessionView, waiting } from 'eve/events';
import type { UseEveAgentStatus } from 'eve/react';

/**
 * Whether every event carries the `meta.position` eve 1.0 (stream v27)
 * resumes from. Events saved by eve < 1.0 do not, and `useEveAgent` throws
 * on them as `initialEvents`.
 */
export function hasStreamPositions(events: readonly unknown[]): events is readonly SessionStreamEvent[] {
    return events.every((event) => {
        const position = (event as { meta?: { position?: { line?: unknown } } } | null)?.meta?.position;
        return typeof position?.line === 'number';
    });
}

/**
 * Whether eve can hydrate these events as `initialEvents`. Besides a missing
 * position, eve throws on an event type it does not know (an agent on a newer
 * eve) and on overlapping or unfinished lines; thrown while the hook mounts,
 * that would blank the page on every open. A store that is never observed
 * opens no connection, so this only folds the events.
 */
export function canHydrate(events: readonly unknown[]): events is readonly SessionStreamEvent[] {
    if (!hasStreamPositions(events)) return false;

    try {
        new SessionStore({ baseUrl: 'http://hydration.invalid', initialEvents: events });
        return true;
    } catch {
        return false;
    }
}

/**
 * The stream cursor a saved event prefix covers: the line after the last
 * complete one. It is what eve resumes from and reports as
 * `session.streamIndex` after hydrating them, whatever the saved cursor says.
 */
export function coveredStreamIndex(events: readonly SessionStreamEvent[]): number {
    // A trailing line without its last event is incomplete; eve replays it from its start.
    for (let index = events.length - 1; index >= 0; index -= 1) {
        const { meta } = events[index]!;
        if (meta.endOfLine !== false) return meta.next ?? meta.position.line + 1;
    }

    return 0;
}

const folded = new WeakMap<readonly SessionStreamEvent[], SessionView>();

/** eve's session view of a saved event array, cached by array identity. */
export function foldHistory(events: readonly SessionStreamEvent[]): SessionView {
    let view = folded.get(events);
    if (!view) {
        view = foldEvents(emptySessionView(), events);
        folded.set(events, view);
    }
    return view;
}

/**
 * The requests for input the active turn is paused on that a person answers
 * in the thread: approvals, questions and budget prompts. A sign-in finishes
 * through its own callback, so it does not count.
 */
export function pendingInteractions(view: SessionView): readonly Interaction[] {
    const turn = activeTurn(view);
    if (!turn) return [];
    const paused = waiting(view, turn.turnId);
    if (paused?.on !== 'interaction') return [];
    return paused.interactions.filter((interaction) => interaction.request.kind !== 'sign-in');
}

/**
 * The turn status the shared chat components were written against. A turn
 * paused on a person stays `streaming`, as it did before eve 1.0: it is still
 * open, and the cards in it carry the controls.
 */
export function toAgentTurnStatus(snapshot: {
    readonly status: UseEveAgentStatus;
    readonly view: SessionView;
    readonly error: Error | undefined;
}): AgentTurnStatus {
    if (snapshot.status === 'resuming') return 'resuming';
    if (snapshot.error !== undefined) return 'error';
    const turn = activeTurn(snapshot.view);
    if (turn !== undefined) return 'streaming';
    return snapshot.status === 'busy' ? 'submitted' : 'ready';
}

/**
 * The idle state a settled thread rests in: nothing outstanding and no open
 * turn, not even one paused on a person.
 */
export function isSettled(snapshot: { readonly status: UseEveAgentStatus; readonly view: SessionView }): boolean {
    return snapshot.status === 'idle' && activeTurn(snapshot.view) === undefined;
}

/**
 * The shared timeline times tool rows and thinking blocks from the old stream
 * event names (`actions.requested` / `action.result`, `reasoning.appended` /
 * `reasoning.completed`). Synthesize those from the v27 call and content
 * events; reasoning is keyed by its message part's step, read off `messages`.
 *
 * A run's reasoning completes when the run settles, after the calls it made,
 * although the model thought before calling them. Like the message parts,
 * its end moves to the run's first call, so the thinking time leaves out the
 * time the calls took and the thinking comes first. Without a delta to time
 * its start (a history may leave progress records out), the run's
 * `model.started` stands in.
 */
export function toActivityEvents(
    events: readonly SessionStreamEvent[] | undefined,
    messages: readonly ChatMessage[],
): readonly ChatStreamEvent[] {
    if (!events?.length) return [];
    const reasoningSteps = new Map<string, { turnId: string; stepIndex: number }>();
    for (const message of messages) {
        const turnId = message.metadata?.turnId;
        if (message.role !== 'assistant' || turnId === undefined) continue;

        for (const part of message.parts) {
            if (part.type !== 'reasoning' || part.stepIndex === undefined) continue;
            const id = (part as { id?: string }).id;
            if (id) reasoningSteps.set(id, { turnId, stepIndex: part.stepIndex });
        }
    }

    // Where each run started and made its first call, and which reasoning parts streamed deltas.
    const runStarts = new Map<string, number>();
    const firstCalls = new Map<string, number>();
    const streamedParts = new Set<string>();
    events.forEach((event, index) => {
        if (event.type === 'model.started' && !runStarts.has(event.data.runId)) runStarts.set(event.data.runId, index);
        else if (event.type === 'content.delta' && reasoningSteps.has(event.data.partId)) {
            streamedParts.add(event.data.partId);
        } else if (event.type === 'call.requested') {
            const runId = event.scope?.runId ?? ('runId' in event.data.owner ? event.data.owner.runId : undefined);
            if (runId !== undefined && !firstCalls.has(runId)) firstCalls.set(runId, index);
        }
    });

    // Each entry sorts by the stream index it stands at; a moved one sorts just before its anchor.
    const entries: Array<{ order: number; event: ChatStreamEvent }> = [];
    const push = (order: number, at: string, type: string, data: ChatStreamEvent['data']) =>
        entries.push({ order, event: { type, meta: { at }, data } });
    const seenReasoning = new Set<string>();
    events.forEach((event, index) => {
        switch (event.type) {
            case 'call.requested':
                push(index, event.meta.at, 'actions.requested', { actions: [{ callId: event.data.callId }] });
                break;
            case 'call.settled':
                push(index, event.meta.at, 'action.result', { result: { callId: event.data.callId } });
                break;
            case 'content.delta': {
                const step = reasoningSteps.get(event.data.partId);
                if (!step || seenReasoning.has(event.data.partId)) break;
                seenReasoning.add(event.data.partId);
                push(index, event.meta.at, 'reasoning.appended', step);
                break;
            }
            case 'content.completed': {
                if (event.data.kind !== 'reasoning') break;
                const step = reasoningSteps.get(event.data.partId);
                if (!step) break;
                const runId = event.data.runId ?? event.scope?.runId;
                const runStart = runId === undefined ? undefined : runStarts.get(runId);
                if (!streamedParts.has(event.data.partId) && runStart !== undefined) {
                    push(runStart + 0.5, events[runStart]!.meta.at, 'reasoning.appended', step);
                }
                const firstCall = runId === undefined ? undefined : firstCalls.get(runId);
                if (firstCall !== undefined && firstCall < index) {
                    push(firstCall - 0.5, events[firstCall]!.meta.at, 'reasoning.completed', step);
                } else {
                    push(index, event.meta.at, 'reasoning.completed', step);
                }
                break;
            }
            default:
                break;
        }
    });

    return entries.sort((left, right) => left.order - right.order).map((entry) => entry.event);
}
