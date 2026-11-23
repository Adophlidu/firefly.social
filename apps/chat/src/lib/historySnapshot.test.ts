import { conversationOf, SessionStore } from 'eve/client';
import { describe, expect, it } from 'vitest';

import type { ChatSessionHistory } from '#/lib/api.js';
import { buildHistorySnapshot, type HistorySnapshotInput } from '#/lib/historySnapshot.js';
import { coveredStreamIndex } from '#/lib/sessionEvents.js';
import {
    content,
    contentDelta,
    modelRun,
    modelSettled,
    sessionStarted,
    sessionStream,
    turnSettled,
    userMessage,
} from '#/lib/testing/sessionStream.js';

/** t1 answered, then regenerated as t2 (which follows t1), then t3. */
function regenerated() {
    return sessionStream()
        .commit(sessionStarted(), ...userMessage('t1', 'd1', 'price?'))
        .commit(...modelRun('t1', 'r1'))
        .progress(contentDelta('t1', 'r1', 'p1', 'old', 'text'))
        .commit(content('t1', 'r1', 'p1', 'old'), modelSettled('t1', 'r1'))
        .commit(...turnSettled('t1', 'd1'), ...userMessage('t2', 'd2', 'price?', { follows: 't1' }))
        .commit(...modelRun('t2', 'r2'))
        .commit(content('t2', 'r2', 'p2', 'new'), modelSettled('t2', 'r2'), ...turnSettled('t2', 'd2'))
        .commit(...userMessage('t3', 'd3', 'thanks', { follows: 't2' }))
        .commit(...turnSettled('t3', 'd3'));
}

const input = (overrides: Partial<HistorySnapshotInput> = {}): HistorySnapshotInput => ({
    sessionId: 'wrun_1',
    base: null,
    events: [],
    streamIndex: 0,
    supersededTurnIds: new Set(),
    feedback: {},
    isArchived: false,
    isBookmarked: false,
    modelId: 'flash',
    now: '2026-11-03T12:00:00.000Z',
    ...overrides,
});

describe('buildHistorySnapshot', () => {
    it('keeps the events, deltas included, and the stream cursor', () => {
        const { events } = regenerated();
        const snapshot = buildHistorySnapshot(input({ events, streamIndex: 40 }));

        expect(snapshot.events).toEqual(events);
        expect(snapshot.streamIndex).toBe(40);
    });

    it('leaves out turns a regenerate replaced, relinked and with whole lines', () => {
        const { events } = regenerated();
        const snapshot = buildHistorySnapshot(input({ events, supersededTurnIds: new Set(['t1']) }));

        const ids = conversationOf(snapshot.events).messages.map((message) => message.id);
        expect(ids).toEqual(['d2:user', 't2:assistant', 'd3:user']);
        expect(
            snapshot.events.some((event) => event.type === 'delivery.admitted' && event.data.deliveryId === 'd1'),
        ).toBe(false);
        // Still covers the whole stream, so eve resumes after it rather than replaying.
        expect(coveredStreamIndex(snapshot.events)).toBe(coveredStreamIndex(events));
        const store = new SessionStore({ baseUrl: 'http://agent.invalid', initialEvents: snapshot.events });
        expect(store.snapshot.messages.map((message) => message.id)).toEqual(ids);
        expect(store.snapshot.status).toBe('idle');
    });

    it('builds a minimal row for a brand-new chat', () => {
        const snapshot = buildHistorySnapshot(input());

        expect(snapshot.session).toMatchObject({
            sessionId: 'wrun_1',
            title: null,
            modelId: 'flash',
            isArchived: false,
            createdAt: '2026-11-03T12:00:00.000Z',
        });
    });

    it('keeps the mounted row and comments but applies the current state', () => {
        const base = {
            session: { sessionId: 'wrun_1', title: 'Gas fees', isArchived: false, createdAt: 'then' },
            events: [],
            feedbackComments: { t1: 'wrong chain' },
        } as unknown as ChatSessionHistory;

        const snapshot = buildHistorySnapshot(
            input({ base, isArchived: true, isBookmarked: true, feedback: { t1: 'dislike' } }),
        );

        expect(snapshot.session).toMatchObject({
            title: 'Gas fees',
            createdAt: 'then',
            isArchived: true,
            isBookmarked: true,
            updatedAt: '2026-11-03T12:00:00.000Z',
        });
        expect(snapshot.feedback).toEqual({ t1: 'dislike' });
        expect(snapshot.feedbackComments).toEqual({ t1: 'wrong chain' });
    });
});

describe('buildHistorySnapshot line repair (mirrors the agent)', () => {
    const snapshotOf = (events: HistorySnapshotInput['events'], superseded: string[]) =>
        buildHistorySnapshot(input({ events, supersededTurnIds: new Set(superseded) })).events;
    const hydrates = (events: HistorySnapshotInput['events']) =>
        new SessionStore({
            baseUrl: 'http://agent.invalid',
            initialEvents: events,
            initialSession: { sessionId: 's1', streamIndex: 0 },
        }).snapshot;

    it('ends a line whose last event was dropped, carrying its line cursor', () => {
        const { events } = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
            .commit(...turnSettled('t1', 'd1'), ...userMessage('t2', 'd2', 'again', { follows: 't1' }))
            .commit(...turnSettled('t2', 'd2'));
        // A reader-supplied cursor on line 0's last event, which belongs to t1.
        const withNext = events.map((event) =>
            event.type === 'delivery.consumed' && event.data.turnId === 't1'
                ? { ...event, meta: { ...event.meta, next: 1 } }
                : event,
        );

        const kept = snapshotOf(withNext, ['t1']);
        const lineZero = kept.filter((event) => event.meta.position.line === 0);
        expect(lineZero.map((event) => [event.type, event.meta.endOfLine, event.meta.next])).toEqual([
            ['session.started', true, 1],
        ]);
        expect(hydrates(kept).messages.map((message) => message.id)).toEqual(['d2:user']);
    });

    it('covers trailing lines dropped whole, so the next read starts after them', () => {
        const { events } = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
            .commit(...turnSettled('t1', 'd1'))
            .commit(...userMessage('t2', 'd2', 'again', { follows: 't1' }))
            .commit(...turnSettled('t2', 'd2'));

        const kept = snapshotOf(events, ['t2']);
        expect(kept.at(-1)?.meta).toMatchObject({ endOfLine: true, next: 4 });
        expect(coveredStreamIndex(kept)).toBe(4);
        expect(hydrates(kept).session?.streamIndex).toBe(4);
    });

    it('drops scope-less deltas of a superseded turn by their part', () => {
        const stream = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
            .commit(...modelRun('t1', 'r1'))
            .progress(contentDelta('t1', 'r1', 'p1', 'He', 'text'))
            .progress({ type: 'content.delta', data: { partId: 'p1', delta: 'llo' } })
            .commit(content('t1', 'r1', 'p1', 'Hello'), modelSettled('t1', 'r1'), ...turnSettled('t1', 'd1'))
            .commit(...userMessage('t2', 'd2', 'again', { follows: 't1' }))
            .commit(...turnSettled('t2', 'd2'));

        const kept = snapshotOf(stream.events, ['t1']);
        expect(kept.some((event) => event.type === 'content.delta')).toBe(false);
        expect(kept.find((event) => event.type === 'turn.started')?.data).toMatchObject({
            turnId: 't2',
            follows: null,
        });
    });
});
