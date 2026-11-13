import { deliveries, type SessionView, turns } from 'eve/events';

/**
 * True when the thread has at least one shareable finished turn: a person's
 * message started it and it has settled, whatever the outcome. Mirrors the
 * backend gate behind `POST …/shares` ("Nothing to share yet: no turn has
 * finished.").
 */
export function hasFinishedShareableTurn(view: SessionView): boolean {
    return turns(view).some(
        (turn) =>
            turn.status === 'settled' &&
            deliveries(view, { turnId: turn.turnId }).some((delivery) => (delivery.parts?.length ?? 0) > 0),
    );
}
