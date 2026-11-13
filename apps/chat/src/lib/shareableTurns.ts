import type { MessageStreamEvent } from 'eve/client';

/**
 * Terminal turn outcomes the share API treats as finished — same set as
 * firefly_agent `agent/lib/shareEvents.ts` (`listShareableTurns`).
 */
const TURN_TERMINAL = new Set(['turn.completed', 'turn.failed', 'turn.cancelled']);

/**
 * True when the thread has at least one shareable finished turn: a user
 * message was received and the turn later ended. Mirrors the backend gate
 * behind `POST …/shares` ("Nothing to share yet: no turn has finished.").
 */
export function hasFinishedShareableTurn(events: readonly MessageStreamEvent[]): boolean {
    const received = new Set<string>();
    const finished = new Set<string>();

    for (const event of events) {
        const turnId = event.data && 'turnId' in event.data ? event.data.turnId : undefined;
        if (typeof turnId !== 'string') continue;

        if (event.type === 'message.received') received.add(turnId);
        else if (TURN_TERMINAL.has(event.type)) finished.add(turnId);
    }

    for (const turnId of finished) {
        if (received.has(turnId)) return true;
    }

    return false;
}
