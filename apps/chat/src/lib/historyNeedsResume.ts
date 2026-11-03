import { isCurrentTurnBoundaryEvent, type MessageStreamEvent } from 'eve/client';

const TURN_END = new Set(['turn.completed', 'turn.failed', 'turn.cancelled']);

/**
 * Whether a loaded history ends inside a turn that eve has to follow.
 *
 * eve 0.80 resumes from the saved cursor only when it holds exactly
 * `streamIndex` events; merged deltas or dropped turns make it replay the
 * whole durable stream from 0, and sends wait until that replay ends. A
 * settled history needs no resume: the next send streams from `streamIndex`.
 */
export function historyNeedsResume(events: readonly MessageStreamEvent[]): boolean {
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
