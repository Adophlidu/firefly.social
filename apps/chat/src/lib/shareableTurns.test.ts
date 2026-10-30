import type { MessageStreamEvent } from 'eve/client';
import { describe, expect, it } from 'vitest';

import { hasFinishedShareableTurn } from '#/lib/shareableTurns.js';

function event(type: MessageStreamEvent['type'], turnId = 'turn_1'): MessageStreamEvent {
    return { type, data: { sequence: 0, turnId }, meta: { at: '2026-10-30T00:00:00Z', id: 'e' } } as MessageStreamEvent;
}

describe('hasFinishedShareableTurn', () => {
    it('is false with no events', () => {
        expect(hasFinishedShareableTurn([])).toBe(false);
    });

    it('is false while the first turn is still streaming', () => {
        expect(
            hasFinishedShareableTurn([event('turn.started'), event('message.received'), event('message.completed')]),
        ).toBe(false);
    });

    it('is true after turn.completed with a received user message', () => {
        expect(
            hasFinishedShareableTurn([event('turn.started'), event('message.received'), event('turn.completed')]),
        ).toBe(true);
    });

    it('counts failed and cancelled turns as finished', () => {
        expect(hasFinishedShareableTurn([event('message.received'), event('turn.failed')])).toBe(true);
        expect(hasFinishedShareableTurn([event('message.received'), event('turn.cancelled')])).toBe(true);
    });

    it('ignores a terminal turn that never received a user message', () => {
        // /compact runs as a turn with no message.received — not shareable.
        expect(hasFinishedShareableTurn([event('turn.started'), event('turn.completed')])).toBe(false);
    });

    it('stays true when a later turn is still running', () => {
        expect(
            hasFinishedShareableTurn([
                event('turn.started', 'turn_1'),
                event('message.received', 'turn_1'),
                event('turn.completed', 'turn_1'),
                event('turn.started', 'turn_2'),
                event('message.received', 'turn_2'),
            ]),
        ).toBe(true);
    });
});
