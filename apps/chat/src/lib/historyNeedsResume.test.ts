import { describe, expect, it } from 'vitest';

import type { ChatSessionHistory } from '#/lib/api.js';
import { historyNeedsResume, isOpenTurnHistory } from '#/lib/historyNeedsResume.js';
import {
    callRequested,
    content,
    contentDelta,
    contextChange,
    interactionOpened,
    interactionSettled,
    modelRun,
    modelSettled,
    sessionStarted,
    sessionStream,
    turnPaused,
    turnSettled,
    userMessage,
} from '#/lib/testing/sessionStream.js';

function started() {
    return sessionStream()
        .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
        .commit(...modelRun('t1', 'r1'));
}

function pausedOn(kind: 'approval' | 'sign-in') {
    const request =
        kind === 'approval'
            ? { kind, prompt: 'Approve tool call: okx_request', options: [{ id: 'approve', label: 'Approve' }] }
            : { kind, prompt: 'Connect OKX', signIn: { name: 'okx_cex', url: 'https://agent/callback/tok' } };
    return started().commit(
        callRequested('t1', 'r1', 'c1', 'okx_request', {}),
        modelSettled('t1', 'r1', 'tool-calls'),
        interactionOpened('t1', 'i1', { callId: 'c1' }, request),
        turnPaused('t1', ['i1']),
    );
}

const history = (events: ChatSessionHistory['events']) => ({ session: {}, events }) as unknown as ChatSessionHistory;

describe('historyNeedsResume', () => {
    it('skips an empty or settled history', () => {
        expect(historyNeedsResume([])).toBe(false);
        const settled = started().commit(
            content('t1', 'r1', 'p1', 'Hi'),
            modelSettled('t1', 'r1'),
            ...turnSettled('t1', 'd1'),
        );
        expect(historyNeedsResume(settled.events)).toBe(false);
    });

    it('treats a failed or cancelled turn as settled', () => {
        expect(
            historyNeedsResume(started().commit(modelSettled('t1', 'r1'), ...turnSettled('t1', 'd1', 'failed')).events),
        ).toBe(false);
        expect(
            historyNeedsResume(
                started().commit(modelSettled('t1', 'r1'), ...turnSettled('t1', 'd1', 'cancelled')).events,
            ),
        ).toBe(false);
    });

    it('resumes a turn still running', () => {
        expect(historyNeedsResume(started().progress(contentDelta('t1', 'r1', 'p1', 'Hel', 'text')).events)).toBe(true);
    });

    it('does not resume a turn paused on an approval: answering opens the stream', () => {
        expect(historyNeedsResume(pausedOn('approval').events)).toBe(false);
    });

    it('resumes while a sign-in waits on its callback', () => {
        const stream = pausedOn('sign-in');
        expect(historyNeedsResume([...stream.events])).toBe(true);
        stream.commit(interactionSettled('t1', 'i1', 'accepted'));
        expect(historyNeedsResume([...stream.events])).toBe(true); // the turn runs on after the sign-in
    });
});

describe('isOpenTurnHistory', () => {
    it('flags a history that ends inside a running turn', () => {
        expect(isOpenTurnHistory(history(started().events))).toBe(true);
    });

    it('keeps settled histories and turns paused on a person', () => {
        expect(isOpenTurnHistory(history([]))).toBe(false);
        expect(
            isOpenTurnHistory(history(started().commit(modelSettled('t1', 'r1'), ...turnSettled('t1', 'd1')).events)),
        ).toBe(false);
        expect(isOpenTurnHistory(history(pausedOn('approval').events))).toBe(false);
        expect(isOpenTurnHistory(history(pausedOn('sign-in').events))).toBe(false);
    });
});

describe('historyNeedsResume with work outside a turn', () => {
    const settled = () =>
        started().commit(content('t1', 'r1', 'p1', 'Hi'), modelSettled('t1', 'r1'), ...turnSettled('t1', 'd1'));

    it('resumes a message admitted but not yet taken in', () => {
        const stream = settled().commit({
            type: 'delivery.admitted',
            data: { deliveryId: 'd2', source: { channel: 'eve' } },
        });
        expect(historyNeedsResume([...stream.events])).toBe(true);
        expect(isOpenTurnHistory(history(stream.events))).toBe(true);
    });

    it('resumes a /compact still running, and not once it settled', () => {
        const [started_, settled_] = contextChange('x1', 'compaction', 'dc');
        const running = settled().commit(...started_!);
        // Copies: the view is cached per array, and the builder appends in place.
        expect(historyNeedsResume([...running.events])).toBe(true);
        expect(historyNeedsResume([...running.commit(...settled_!).events])).toBe(false);
    });
});
