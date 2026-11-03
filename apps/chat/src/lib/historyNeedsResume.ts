import { isCurrentTurnBoundaryEvent, type MessageStreamEvent } from 'eve/client';

import type { ChatSessionHistory } from '#/lib/api.js';

const TURN_END = new Set(['turn.completed', 'turn.failed', 'turn.cancelled']);

/**
 * Whether a loaded history ends inside a turn that eve has to follow.
 *
 * eve 0.80 resumes from the saved cursor only when it holds exactly
 * `streamIndex` events; dropped turns make it replay the whole durable
 * stream from 0, and sends wait until that replay ends. A settled history
 * needs no resume: the next send streams from `streamIndex`.
 */
function scanTurnLifecycle(events: readonly MessageStreamEvent[]) {
    let lastTurnStart = -1;
    let lastLifecycle: MessageStreamEvent | undefined;
    events.forEach((event, index) => {
        if (event.type === 'turn.started') {
            lastTurnStart = index;
            lastLifecycle = event;
        } else if (TURN_END.has(event.type) || isCurrentTurnBoundaryEvent(event)) {
            lastLifecycle = event;
        }
    });
    return { lastTurnStart, lastLifecycle };
}

export function historyNeedsResume(events: readonly MessageStreamEvent[]): boolean {
    const { lastTurnStart, lastLifecycle } = scanTurnLifecycle(events);
    if (lastLifecycle?.type === 'turn.started') return true;

    // A sign-in still waiting on its callback can continue the turn after it settles.
    const pendingSignIns = new Set<string>();
    for (const event of events.slice(Math.max(lastTurnStart, 0))) {
        const name = (event.data as { name?: unknown }).name;
        if (typeof name !== 'string') continue;
        if (event.type === 'authorization.required') pendingSignIns.add(name);
        else if (event.type === 'authorization.completed') pendingSignIns.delete(name);
    }
    return pendingSignIns.size > 0;
}

/**
 * A cached history that ends inside a running turn. Only settled turns are
 * cached now, so such an entry was written from a live cursor by the reverted
 * mid-turn cache (#11585); resuming from it never ends.
 */
export function isOpenTurnHistory(history: ChatSessionHistory): boolean {
    return scanTurnLifecycle(history.events).lastLifecycle?.type === 'turn.started';
}

// Threads this tab closed while a turn was in flight. Their cached history
// predates that turn, so a reopen has to resume even though it reads settled.
const leftMidTurn = new Set<string>();

export function markLeftMidTurn(sessionId: string): void {
    leftMidTurn.add(sessionId);
}

export function wasLeftMidTurn(sessionId: string): boolean {
    return leftMidTurn.has(sessionId);
}

export function clearLeftMidTurn(sessionId: string): void {
    leftMidTurn.delete(sessionId);
}
