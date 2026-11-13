import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { describe, expect, it } from 'vitest';

import {
    content,
    contextChange,
    modelRun,
    modelSettled,
    sessionStarted,
    sessionStream,
    turnSettled,
    userMessage,
} from '#/lib/testing/sessionStream.js';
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

function user(id: string, status?: 'complete' | 'submitted'): ChatMessage {
    return { id, role: 'user', metadata: status ? { status } : undefined, parts: [{ type: 'text', text: id }] };
}

function assistant(id: string): ChatMessage {
    return { id, role: 'assistant', parts: [{ type: 'text', text: id, state: 'done' }] };
}

describe('collectUserMessageTimes', () => {
    const stream = () =>
        sessionStream('2026-10-02T15:23:49.000Z')
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
            .commit(...turnSettled('t1', 'd1'))
            .commit(...userMessage('t2', 'd2', 'again', { follows: 't1' }));

    it('times a consumed message by its delivery, and one this tab sent by its turn', () => {
        const { events } = stream();
        const times = collectUserMessageTimes(events, [
            user('d1:user', 'complete'),
            { id: 'optimistic:sub-1:user', role: 'user', parts: [], metadata: { status: 'complete', turnId: 't2' } },
        ]);
        expect(Object.fromEntries(times)).toEqual({
            'd1:user': Date.parse('2026-10-02T15:23:49.000Z'),
            'optimistic:sub-1:user': Date.parse('2026-10-02T15:23:51.000Z'),
        });
    });

    it('times /clear and /compact rows by their context change', () => {
        const builder = stream();
        for (const [change, kind] of [
            ['x1', 'clear'],
            ['x2', 'compaction'],
        ] as const) {
            const [started, settled] = contextChange(change, kind, `dc-${change}`);
            builder.commit(...started!).commit(...settled!);
        }

        const times = collectUserMessageTimes(builder.events, []);
        expect(times.get('command:clear:x1')).toBe(Date.parse('2026-10-02T15:23:53.000Z'));
        expect(times.get('command:compact:x2')).toBe(Date.parse('2026-10-02T15:23:55.000Z'));
    });

    it('skips a message it has no time for', () => {
        expect(collectUserMessageTimes(undefined, [user('d9:user', 'complete')]).size).toBe(0);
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
    it('keeps the turn settlement, or the latest finished text while it runs', () => {
        const { events } = sessionStream('2026-10-02T15:23:49.000Z')
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
            .commit(...modelRun('t1', 'r1'))
            .commit(content('t1', 'r1', 'p1', 'Hello'), modelSettled('t1', 'r1'))
            .commit(...turnSettled('t1', 'd1'))
            .commit(...userMessage('t2', 'd2', 'more', { follows: 't1' }))
            .commit(...modelRun('t2', 'r2'))
            .commit(content('t2', 'r2', 'p2', 'Partial', 'text', 'narration'));
        expect(Object.fromEntries(collectTurnEndTimes(events))).toEqual({
            t1: Date.parse('2026-10-02T15:23:52.000Z'),
            t2: Date.parse('2026-10-02T15:23:55.000Z'),
        });
    });
});
