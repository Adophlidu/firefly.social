import type { MessageStreamEvent } from 'eve/client';
import { describe, expect, it } from 'vitest';

import {
    appendStreamEvents,
    applyNewStreamEvents,
    catchUpCompletedTurnEvents,
    consumeUntilTurnBoundary,
    continuationTokenFromEvents,
    eventsAfterPrefix,
    foldChatEvents,
    readLatestStreamEvent,
    shouldResumeInFlightTurn,
    withResumedEvents,
} from '#/lib/resumeInFlightTurn.js';

const at = '2026-01-01T00:00:00.000Z';

function waiting(id: string, continuationToken = 'tok'): MessageStreamEvent {
    return {
        type: 'session.waiting',
        data: { continuationToken, wait: 'next-user-message' },
        meta: { at, id },
    };
}

function appended(id: string, text: string): MessageStreamEvent {
    return {
        type: 'message.appended',
        data: { messageDelta: text, messageSoFar: text, sequence: 1, stepIndex: 0, turnId: 'turn-1' },
        meta: { at, id },
    };
}

function turnStarted(id: string): MessageStreamEvent {
    return {
        type: 'turn.started',
        data: { sequence: 0, turnId: 'turn-1' },
        meta: { at, id },
    };
}

function inputRequested(id: string): MessageStreamEvent {
    return {
        type: 'input.requested',
        data: {
            requests: [
                {
                    action: { callId: 'call-1', input: {}, kind: 'tool-call', toolName: 'ask_question' },
                    kind: 'question',
                    prompt: 'Which one?',
                    requestId: 'req-1',
                },
            ],
            sequence: 2,
            stepIndex: 0,
            turnId: 'turn-1',
        },
        meta: { at, id },
    };
}

describe('shouldResumeInFlightTurn', () => {
    it('does not resume an empty or idle session', () => {
        expect(shouldResumeInFlightTurn([])).toBe(false);
        expect(shouldResumeInFlightTurn([waiting('evt-1')])).toBe(false);
        expect(
            shouldResumeInFlightTurn([
                {
                    type: 'session.completed',
                    meta: { at, id: 'evt-1' },
                },
            ]),
        ).toBe(false);
        expect(
            shouldResumeInFlightTurn([
                {
                    type: 'session.failed',
                    data: { code: 'failed', message: 'boom', sessionId: 'ses-1' },
                    meta: { at, id: 'evt-1' },
                },
            ]),
        ).toBe(false);
    });

    it('resumes when history ends mid-generation', () => {
        expect(shouldResumeInFlightTurn([turnStarted('evt-1')])).toBe(true);
        expect(shouldResumeInFlightTurn([appended('evt-1', 'Hel')])).toBe(true);
        expect(
            shouldResumeInFlightTurn([
                {
                    type: 'turn.cancelled',
                    data: { sequence: 1, turnId: 'turn-1' },
                    meta: { at, id: 'evt-1' },
                },
            ]),
        ).toBe(true);
    });

    it('does not resume a parked HITL prompt', () => {
        expect(shouldResumeInFlightTurn([inputRequested('evt-1')])).toBe(false);
    });
});

describe('applyNewStreamEvents', () => {
    it('skips extra events already present in the prefix', () => {
        const prefix = [appended('evt-1', 'Hel')];
        const extra = [appended('evt-1', 'Hel'), appended('evt-2', 'lo')];
        expect(applyNewStreamEvents(foldChatEvents(prefix), prefix, extra)).toEqual(
            foldChatEvents([prefix[0], extra[1]]),
        );
    });
});

describe('appendStreamEvents', () => {
    it('drops replayed events with the same meta.id', () => {
        const first = appended('evt-1', 'Hel');
        const replay = appended('evt-1', 'Hel');
        const next = appended('evt-2', 'lo');
        expect(appendStreamEvents([first], [replay, next])).toEqual([first, next]);
    });
});

describe('continuationTokenFromEvents', () => {
    it('reads the newest session.waiting token', () => {
        expect(continuationTokenFromEvents([appended('evt-1', 'Hi')])).toBeUndefined();
        expect(continuationTokenFromEvents([waiting('evt-1', 'old'), waiting('evt-2', 'new')])).toBe('new');
    });
});

describe('withResumedEvents', () => {
    it('appends extra events and refreshes the continuation token', () => {
        const history = {
            session: {
                sessionId: 'ses-1',
                channel: null,
                title: null,
                isPinned: false,
                pinnedAt: null,
                isArchived: false,
                archivedAt: null,
                createdAt: at,
                updatedAt: at,
                continuationToken: 'old',
            },
            events: [appended('evt-1', 'Hel')],
        };
        const extra = [appended('evt-2', 'lo'), waiting('evt-3', 'fresh')];
        const next = withResumedEvents(history, extra);
        expect(next.events).toHaveLength(3);
        expect(next.session.continuationToken).toBe('fresh');
        expect(next.session.sessionId).toBe('ses-1');
    });
});

describe('consumeUntilTurnBoundary', () => {
    it('stops on session.waiting and reports settled', async () => {
        async function* stream() {
            yield appended('evt-1', 'Hi');
            yield waiting('evt-2');
            yield appended('evt-3', 'ignored');
        }

        const seen: string[] = [];
        const result = await consumeUntilTurnBoundary(stream(), (event) => seen.push(event.meta.id));
        expect(result).toBe('settled');
        expect(seen).toEqual(['evt-1', 'evt-2']);
    });

    it('reports ended when the iterator returns without a boundary', async () => {
        async function* stream() {
            yield appended('evt-1', 'Hi');
        }

        const result = await consumeUntilTurnBoundary(stream(), () => undefined);
        expect(result).toBe('ended');
    });
});

describe('readLatestStreamEvent', () => {
    it('returns the first event and stops', async () => {
        async function* stream() {
            yield waiting('evt-1');
            yield appended('evt-2', 'ignored');
        }

        await expect(readLatestStreamEvent(stream())).resolves.toEqual(waiting('evt-1'));
    });

    it('returns undefined when the stream is empty', async () => {
        async function* stream(): AsyncGenerator<MessageStreamEvent> {}

        await expect(readLatestStreamEvent(stream())).resolves.toBeUndefined();
    });
});

describe('eventsAfterPrefix', () => {
    it('drops events whose meta.id is already in the prefix', () => {
        const prefix = [appended('evt-1', 'Hel')];
        const next = [appended('evt-1', 'Hel'), appended('evt-2', 'lo'), waiting('evt-3')];
        expect(eventsAfterPrefix(prefix, next)).toEqual([appended('evt-2', 'lo'), waiting('evt-3')]);
    });
});

describe('catchUpCompletedTurnEvents', () => {
    it('keeps a probed boundary that a stale history read omitted', () => {
        const prefix = [appended('evt-1', 'Hi')];
        expect(catchUpCompletedTurnEvents(prefix, prefix, waiting('evt-2'))).toEqual([waiting('evt-2')]);
    });

    it('does not duplicate a boundary already in the fresh suffix', () => {
        const prefix = [appended('evt-1', 'Hi')];
        const fresh = [appended('evt-1', 'Hi'), appended('evt-2', '!'), waiting('evt-3')];
        expect(catchUpCompletedTurnEvents(prefix, fresh, waiting('evt-3'))).toEqual([
            appended('evt-2', '!'),
            waiting('evt-3'),
        ]);
    });
});
