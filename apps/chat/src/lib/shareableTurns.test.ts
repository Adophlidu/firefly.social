import { emptySessionView, foldEvents } from 'eve/events';
import { describe, expect, it } from 'vitest';

import { hasFinishedShareableTurn } from '#/lib/shareableTurns.js';
import { contextChange, sessionStarted, sessionStream, turnSettled, userMessage } from '#/lib/testing/sessionStream.js';

const view = (events: Parameters<typeof foldEvents>[1]) => foldEvents(emptySessionView(), events);

describe('hasFinishedShareableTurn', () => {
    it('is false with no events', () => {
        expect(hasFinishedShareableTurn(view([]))).toBe(false);
    });

    it('is false while the first turn is still running', () => {
        const stream = sessionStream().commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'));
        expect(hasFinishedShareableTurn(view(stream.events))).toBe(false);
    });

    it('is true once a turn a person started settles, whatever its outcome', () => {
        for (const outcome of ['completed', 'failed', 'cancelled'] as const) {
            const stream = sessionStream()
                .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
                .commit(...turnSettled('t1', 'd1', outcome));
            expect(hasFinishedShareableTurn(view(stream.events))).toBe(true);
        }
    });

    it('ignores a context change, which no person message starts', () => {
        const [started, settled] = contextChange('x1', 'compaction', 'dc');
        const stream = sessionStream()
            .commit(sessionStarted(), ...started!)
            .commit(...settled!);
        expect(hasFinishedShareableTurn(view(stream.events))).toBe(false);
    });

    it('stays true when a later turn is still running', () => {
        const stream = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
            .commit(...turnSettled('t1', 'd1'))
            .commit(...userMessage('t2', 'd2', 'more', { follows: 't1' }));
        expect(hasFinishedShareableTurn(view(stream.events))).toBe(true);
    });
});
