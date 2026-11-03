import type { EveMessage, MessageStreamEvent } from 'eve/client';
import { describe, expect, it } from 'vitest';

import {
    collectTurnEndTimes,
    collectUserMessageTimes,
    formatTimeSeparator,
    resolveTimeSeparators,
} from '#/lib/timeSeparators.js';

// Local wall-clock times so day boundaries hold in any test time zone.
const NOW = new Date(2026, 9, 5, 11, 40).getTime(); // Mon Oct 5 2026
const FRIDAY_NIGHT = new Date(2026, 9, 2, 23, 23).getTime();
const FRIDAY_LATER = new Date(2026, 9, 2, 23, 50).getTime();
const TODAY_MORNING = new Date(2026, 9, 5, 9, 0).getTime();

function user(id: string, status?: 'complete' | 'submitted'): EveMessage {
    return { id, role: 'user', metadata: status ? { status } : undefined, parts: [{ type: 'text', text: id }] };
}

function assistant(id: string): EveMessage {
    return { id, role: 'assistant', parts: [{ type: 'text', text: id, state: 'done' }] };
}

function received(id: string | undefined, at: string, turnId = 't1', sequence = 0): MessageStreamEvent {
    return {
        type: 'message.received',
        data: { message: 'hi', sequence, turnId },
        meta: { at, id },
    } as MessageStreamEvent;
}

describe('collectUserMessageTimes', () => {
    it('keys message.received times by the user message id eve derives', () => {
        const times = collectUserMessageTimes([
            received('evt-1', '2026-10-02T15:23:49.480Z'),
            received(undefined, '2026-10-05T03:40:23.834Z', 't2', 3),
            { type: 'turn.completed', data: { turnId: 't1' }, meta: { at: '2026-10-02T15:24:00Z', id: 'x' } },
        ] as MessageStreamEvent[]);
        expect(Object.fromEntries(times)).toEqual({
            'evt-1:user': Date.parse('2026-10-02T15:23:49.480Z'),
            't2:3:user': Date.parse('2026-10-05T03:40:23.834Z'),
        });
    });

    it('keys context.cleared times by the /clear command row', () => {
        const times = collectUserMessageTimes([
            {
                type: 'context.cleared',
                data: { sequence: 4, sessionId: 's1', turnId: 't3' },
                meta: { at: '2026-10-05T03:41:00.000Z', id: 'evt-9' },
            },
        ] as MessageStreamEvent[]);
        expect(Object.fromEntries(times)).toEqual({
            'command:clear:evt-9': Date.parse('2026-10-05T03:41:00.000Z'),
        });
    });

    it('keys compaction.completed times by the /compact command row', () => {
        const times = collectUserMessageTimes([
            {
                type: 'compaction.completed',
                data: { modelId: 'm', sequence: 4, sessionId: 's1', stepIndex: 0, turnId: 't3' },
                meta: { at: '2026-10-05T03:41:00.000Z', id: 'evt-9' },
            },
        ] as MessageStreamEvent[]);
        expect(Object.fromEntries(times)).toEqual({
            'command:compact:evt-9': Date.parse('2026-10-05T03:41:00.000Z'),
        });
    });

    it('skips events with an unparseable time', () => {
        expect(collectUserMessageTimes([received('evt-1', 'not a date')]).size).toBe(0);
    });
});

describe('resolveTimeSeparators', () => {
    it('labels nothing in a thread that started today', () => {
        const messages = [user('q1', 'complete'), assistant('a1'), user('q2', 'submitted')];
        const times = new Map([['q1', TODAY_MORNING]]);
        expect(resolveTimeSeparators(messages, times, NOW).size).toBe(0);
    });

    it('labels today when includeToday is set (shared snapshots)', () => {
        const messages = [user('q1', 'complete'), assistant('a1'), user('q2', 'submitted')];
        const times = new Map([['q1', TODAY_MORNING]]);
        expect(Object.fromEntries(resolveTimeSeparators(messages, times, NOW, { includeToday: true }))).toEqual({
            q1: TODAY_MORNING,
        });
    });

    it('still labels each later calendar day once when includeToday is set', () => {
        const messages = [user('q1', 'complete'), assistant('a1'), user('q2', 'complete'), assistant('a2')];
        const times = new Map([
            ['q1', FRIDAY_NIGHT],
            ['q2', TODAY_MORNING],
        ]);
        expect(Object.fromEntries(resolveTimeSeparators(messages, times, NOW, { includeToday: true }))).toEqual({
            q1: FRIDAY_NIGHT,
            q2: TODAY_MORNING,
        });
    });

    it('labels the first question of an earlier day once', () => {
        const messages = [user('q1', 'complete'), assistant('a1'), user('q2', 'complete'), assistant('a2')];
        const times = new Map([
            ['q1', FRIDAY_NIGHT],
            ['q2', FRIDAY_LATER],
        ]);
        expect(Object.fromEntries(resolveTimeSeparators(messages, times, NOW))).toEqual({ q1: FRIDAY_NIGHT });
    });

    it('starts a new labelled group when an old thread is continued today', () => {
        const messages = [user('q1', 'complete'), assistant('a1'), user('q2', 'complete'), user('q3', 'submitted')];
        const times = new Map([
            ['q1', FRIDAY_NIGHT],
            ['q2', TODAY_MORNING],
        ]);
        expect(Object.fromEntries(resolveTimeSeparators(messages, times, NOW))).toEqual({
            q1: FRIDAY_NIGHT,
            q2: TODAY_MORNING,
        });
    });

    it('dates an unconfirmed question to now', () => {
        const messages = [user('q1', 'complete'), assistant('a1'), user('optimistic:s1:user', 'submitted')];
        const times = new Map([['q1', FRIDAY_NIGHT]]);
        expect(Object.fromEntries(resolveTimeSeparators(messages, times, NOW))).toEqual({
            q1: FRIDAY_NIGHT,
            'optimistic:s1:user': NOW,
        });
    });

    it('skips a confirmed question with no known time', () => {
        const messages = [user('q1', 'complete'), user('q2', 'complete')];
        const times = new Map([['q2', FRIDAY_NIGHT]]);
        expect(Object.fromEntries(resolveTimeSeparators(messages, times, NOW))).toEqual({ q2: FRIDAY_NIGHT });
    });
});

describe('formatTimeSeparator', () => {
    // ICU puts a narrow no-break space before AM/PM on newer Node versions.
    const format = (time: number, locale = 'en') => {
        const label = formatTimeSeparator(time, { locale, now: NOW });
        return { ...label, time: label.time.replace(/\s/g, ' ') };
    };

    it('names today and yesterday', () => {
        expect(format(TODAY_MORNING)).toEqual({ day: 'Today', time: '9:00 AM' });
        expect(format(new Date(2026, 9, 4, 21, 5).getTime()).day).toBe('Yesterday');
        expect(format(TODAY_MORNING, 'zh-Hans').day).toBe('今天');
    });

    it('uses the weekday within the last week', () => {
        expect(format(FRIDAY_NIGHT)).toEqual({ day: 'Friday', time: '11:23 PM' });
        expect(format(new Date(2026, 8, 29, 8, 0).getTime()).day).toBe('Tuesday');
    });

    it('uses the date beyond a week, adding the year only for another year', () => {
        expect(format(new Date(2026, 8, 28, 8, 0).getTime()).day).toBe('Sep 28');
        expect(format(new Date(2025, 8, 12, 15, 10).getTime()).day).toBe('Sep 12, 2025');
    });
});

describe('collectTurnEndTimes', () => {
    it('keeps the last end event per turn and ignores other events', () => {
        const times = collectTurnEndTimes([
            received('evt-1', '2026-10-02T15:23:49.480Z'),
            { type: 'message.completed', data: { turnId: 't1' }, meta: { at: '2026-10-02T15:23:55Z', id: 'a' } },
            { type: 'turn.completed', data: { turnId: 't1' }, meta: { at: '2026-10-02T15:24:00Z', id: 'b' } },
            { type: 'turn.failed', data: { turnId: 't2' }, meta: { at: 'not a date', id: 'c' } },
        ] as MessageStreamEvent[]);
        expect(Object.fromEntries(times)).toEqual({ t1: Date.parse('2026-10-02T15:24:00Z') });
    });
});
