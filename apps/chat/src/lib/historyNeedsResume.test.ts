import type { MessageStreamEvent } from 'eve/client';
import { describe, expect, it } from 'vitest';

import { clearLeftMidTurn, historyNeedsResume, markLeftMidTurn, wasLeftMidTurn } from '#/lib/historyNeedsResume.js';

const event = (type: string, data: Record<string, unknown> = {}) =>
    ({ type, data: { turnId: 't1', ...data }, meta: {} }) as unknown as MessageStreamEvent;

describe('historyNeedsResume', () => {
    it('skips an empty or settled history', () => {
        expect(historyNeedsResume([])).toBe(false);
        expect(
            historyNeedsResume([
                event('turn.started'),
                event('message.appended'),
                event('turn.completed'),
                event('session.waiting'),
            ]),
        ).toBe(false);
    });

    it('treats a failed or cancelled turn as settled', () => {
        expect(historyNeedsResume([event('turn.started'), event('turn.failed')])).toBe(false);
        expect(historyNeedsResume([event('turn.started'), event('turn.cancelled')])).toBe(false);
    });

    it('resumes a turn still running or waiting on input', () => {
        expect(historyNeedsResume([event('turn.started'), event('message.appended')])).toBe(true);
        expect(historyNeedsResume([event('turn.started'), event('input.requested'), event('turn.waiting')])).toBe(true);
    });

    it('resumes while a sign-in waits on its callback', () => {
        const required = event('authorization.required', { name: 'okx' });
        const completed = event('authorization.completed', { name: 'okx' });

        expect(historyNeedsResume([event('turn.started'), required, event('session.waiting')])).toBe(true);
        expect(historyNeedsResume([event('turn.started'), required, completed, event('session.waiting')])).toBe(false);
    });

    it('ignores sign-ins of earlier turns', () => {
        expect(
            historyNeedsResume([
                event('turn.started'),
                event('authorization.required', { name: 'okx' }),
                event('turn.completed'),
                event('turn.started', { turnId: 't2' }),
                event('turn.completed', { turnId: 't2' }),
            ]),
        ).toBe(false);
    });
});

describe('left mid-turn marker', () => {
    it('remembers a thread closed mid-turn until it is cleared', () => {
        expect(wasLeftMidTurn('s1')).toBe(false);
        markLeftMidTurn('s1');
        expect(wasLeftMidTurn('s1')).toBe(true);
        expect(wasLeftMidTurn('s2')).toBe(false);
        clearLeftMidTurn('s1');
        expect(wasLeftMidTurn('s1')).toBe(false);
    });
});
