import { emptySessionView, foldEvents } from 'eve/events';
import { describe, expect, it } from 'vitest';

import {
    contextChange,
    modelRun,
    sessionStarted,
    sessionStream,
    turnSettled,
    userMessage,
} from '#/lib/testing/sessionStream.js';
import { findTrailingTurnFailure, turnFailureError } from '#/lib/turnFailure.js';

const failure = { code: 'MODEL_CALL_FAILED', message: 'This request requires more credits.' };

function failedTurn() {
    return sessionStream()
        .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
        .commit(...modelRun('t1', 'r1'))
        .commit(
            {
                type: 'model.settled',
                scope: { turnId: 't1', runId: 'r1' },
                data: { runId: 'r1', outcome: 'failed', error: failure },
            },
            ...turnSettled('t1', 'd1', 'failed', { error: failure }),
        );
}

const view = (events: Parameters<typeof foldEvents>[1]) => foldEvents(emptySessionView(), events);

describe('findTrailingTurnFailure', () => {
    it('reports the failed latest turn, named by its code', () => {
        const found = findTrailingTurnFailure(view(failedTurn().events));
        expect(found).toEqual({ turnId: 't1', ...failure });
        const error = turnFailureError(found!);
        expect(error.name).toBe('MODEL_CALL_FAILED');
        expect(error.message).toBe('This request requires more credits.');
    });

    it('clears once a later turn starts', () => {
        const stream = failedTurn().commit(...userMessage('t2', 'd2', 'again', { follows: 't1' }));
        expect(findTrailingTurnFailure(view(stream.events))).toBeUndefined();
    });

    it('ignores completed and cleared tails', () => {
        const completed = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
            .commit(...turnSettled('t1', 'd1'));
        expect(findTrailingTurnFailure(view(completed.events))).toBeUndefined();

        const [started, settled] = contextChange('x1', 'clear', 'dc');
        const cleared = failedTurn()
            .commit(...started!)
            .commit(...settled!);
        expect(findTrailingTurnFailure(view(cleared.events))).toBeUndefined();
        expect(findTrailingTurnFailure(view([]))).toBeUndefined();
    });
});
