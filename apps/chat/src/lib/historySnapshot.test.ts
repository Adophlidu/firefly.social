import type { MessageStreamEvent } from 'eve/client';
import { describe, expect, it } from 'vitest';

import type { ChatSessionHistory } from '#/lib/api.js';
import { buildHistorySnapshot, type HistorySnapshotInput } from '#/lib/historySnapshot.js';

const delta = (text: string, id: string, turnId: string) =>
    ({
        type: 'message.appended',
        data: { messageDelta: text, sequence: 0, stepIndex: 0, turnId },
        meta: { id },
    }) as unknown as MessageStreamEvent;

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
    it('merges streamed deltas and keeps the stream cursor', () => {
        const snapshot = buildHistorySnapshot(
            input({ events: [delta('Hel', 'e1', 't1'), delta('lo', 'e2', 't1')], streamIndex: 40 }),
        );

        expect(snapshot.events).toEqual([delta('Hello', 'e1', 't1')]);
        expect(snapshot.streamIndex).toBe(40);
    });

    it('leaves out turns a regenerate replaced', () => {
        const snapshot = buildHistorySnapshot(
            input({
                events: [delta('old', 'e1', 't1'), delta('new', 'e2', 't2')],
                supersededTurnIds: new Set(['t1']),
            }),
        );

        expect(snapshot.events).toEqual([delta('new', 'e2', 't2')]);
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
