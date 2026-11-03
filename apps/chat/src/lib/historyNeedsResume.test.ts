import type { MessageStreamEvent } from 'eve/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { ChatSessionHistory } from '#/lib/api.js';
import {
    allowQuietResume,
    clearLeftMidTurn,
    historyNeedsResume,
    markLeftMidTurn,
    trimHistoryToSettled,
    wasLeftMidTurn,
} from '#/lib/historyNeedsResume.js';

const event = (type: string, data: Record<string, unknown> = {}) =>
    ({ type, data: { turnId: 't1', ...data }, meta: {} }) as unknown as MessageStreamEvent;

function installMemoryLocalStorage() {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
            getItem: (key: string) => store.get(key) ?? null,
            setItem: (key: string, value: string) => {
                store.set(key, value);
            },
            removeItem: (key: string) => {
                store.delete(key);
            },
            clear: () => store.clear(),
        },
    });
}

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
    beforeEach(() => {
        installMemoryLocalStorage();
    });

    afterEach(() => {
        clearLeftMidTurn('s1');
        clearLeftMidTurn('s2');
        localStorage.clear();
    });

    it('remembers a thread closed mid-turn until it is cleared', () => {
        expect(wasLeftMidTurn('s1')).toBe(false);
        markLeftMidTurn('s1');
        expect(wasLeftMidTurn('s1')).toBe(true);
        expect(wasLeftMidTurn('s2')).toBe(false);
        clearLeftMidTurn('s1');
        expect(wasLeftMidTurn('s1')).toBe(false);
    });

    it('survives an in-memory miss via localStorage (tab close)', () => {
        markLeftMidTurn('s1');
        const raw = localStorage.getItem('firefly-chat:left-mid-turn');
        expect(raw).toContain('s1');
        // clearLeftMidTurn drops both; restore storage to simulate a new JS realm.
        clearLeftMidTurn('s1');
        localStorage.setItem('firefly-chat:left-mid-turn', raw!);
        expect(wasLeftMidTurn('s1')).toBe(true);
    });

    it('ignores expired marks', () => {
        const eightDaysAgo = Date.now() - 8 * 24 * 60 * 60 * 1000;
        localStorage.setItem('firefly-chat:left-mid-turn', JSON.stringify({ s1: eightDaysAgo }));
        expect(wasLeftMidTurn('s1')).toBe(false);
    });
});

describe('allowQuietResume', () => {
    it('blocks quiet resume after leaving mid-turn', () => {
        expect(allowQuietResume(false)).toBe(true);
        expect(allowQuietResume(true)).toBe(false);
    });
});

describe('trimHistoryToSettled', () => {
    const history = (streamIndex: number, events: MessageStreamEvent[]): ChatSessionHistory =>
        ({ session: { sessionId: 's1' }, events, streamIndex }) as unknown as ChatSessionHistory;

    it('drops a trailing open turn and rewinds the stream cursor', () => {
        const trimmed = trimHistoryToSettled(
            history(5, [
                event('turn.started'),
                event('message.appended'),
                event('turn.completed'),
                event('turn.started', { turnId: 't2' }),
                event('message.appended', { turnId: 't2' }),
            ]),
        );
        expect(trimmed.events).toHaveLength(3);
        expect(trimmed.streamIndex).toBe(3);
        expect(historyNeedsResume(trimmed.events)).toBe(false);
    });

    it('leaves a settled history unchanged', () => {
        const settled = history(3, [event('turn.started'), event('message.appended'), event('turn.completed')]);
        expect(trimHistoryToSettled(settled)).toBe(settled);
    });
});
