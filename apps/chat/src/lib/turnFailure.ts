import type { MessageStreamEvent } from 'eve/client';

/**
 * eve's client only reports `session.failed` as an error. A non-terminal
 * `turn.failed` (a model call refused before any output, say) settles the
 * store back to `ready` with no assistant row, so the thread showed nothing.
 * Returns that failure while it is still the thread's latest turn outcome.
 */
export function findTrailingTurnFailure(events: readonly MessageStreamEvent[]): Error | undefined {
    for (let index = events.length - 1; index >= 0; index -= 1) {
        const event = events[index];
        if (!event) continue;
        if (event.type === 'turn.failed') {
            const error = new Error(event.data.message);
            error.name = event.data.code;
            return error;
        }
        if (
            event.type === 'turn.started' ||
            event.type === 'turn.completed' ||
            event.type === 'turn.cancelled' ||
            event.type === 'context.cleared'
        ) {
            return undefined;
        }
    }
    return undefined;
}
