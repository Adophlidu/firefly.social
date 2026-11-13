import type { MessageStreamEvent } from 'eve/client';
import { describe, expect, it } from 'vitest';

import { findTrailingTurnFailure } from '#/lib/turnFailure.js';

const meta = { at: '2026-10-22T02:38:38.000Z' };

function event(type: MessageStreamEvent['type'], data: Record<string, unknown> = {}): MessageStreamEvent {
    return { type, data: { sequence: 0, turnId: 'turn_0', ...data }, meta } as MessageStreamEvent;
}

const failed = event('turn.failed', {
    code: 'MODEL_CALL_FAILED',
    message: 'This request requires more credits.',
    terminal: false,
});

describe('findTrailingTurnFailure', () => {
    it('reports a failed turn followed by session.waiting', () => {
        const error = findTrailingTurnFailure([
            event('turn.started'),
            event('step.failed', { code: 'MODEL_CALL_FAILED', message: 'x', stepIndex: 0 }),
            failed,
            event('session.waiting', { wait: 'next-user-message' }),
        ]);

        expect(error?.name).toBe('MODEL_CALL_FAILED');
        expect(error?.message).toBe('This request requires more credits.');
    });

    it('clears once a later turn starts', () => {
        expect(findTrailingTurnFailure([event('turn.started'), failed, event('turn.started')])).toBeUndefined();
    });

    it('ignores completed, cancelled and cleared tails', () => {
        expect(findTrailingTurnFailure([failed, event('turn.completed')])).toBeUndefined();
        expect(findTrailingTurnFailure([failed, event('turn.cancelled')])).toBeUndefined();
        expect(findTrailingTurnFailure([failed, event('context.cleared')])).toBeUndefined();
        expect(findTrailingTurnFailure([])).toBeUndefined();
    });
});
