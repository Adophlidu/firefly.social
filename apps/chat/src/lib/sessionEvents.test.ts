import { conversationOf, SessionStore } from 'eve/client';
import { describe, expect, it } from 'vitest';

import { projectChatMessages } from '#/lib/chatMessages.js';
import {
    canHydrate,
    coveredStreamIndex,
    foldHistory,
    hasStreamPositions,
    isSettled,
    pendingInteractions,
    toActivityEvents,
    toAgentTurnStatus,
} from '#/lib/sessionEvents.js';
import {
    callRequested,
    callSettled,
    callStarted,
    content,
    contentDelta,
    interactionOpened,
    modelRun,
    modelSettled,
    sessionStarted,
    sessionStream,
    turnPaused,
    turnSettled,
    userMessage,
} from '#/lib/testing/sessionStream.js';

function pausedOnQuestion() {
    return sessionStream()
        .commit(sessionStarted(), ...userMessage('t1', 'd1', 'swap?'))
        .commit(...modelRun('t1', 'r1'))
        .commit(
            callRequested('t1', 'r1', 'c1', 'ask_question', { prompt: 'Which chain?' }),
            modelSettled('t1', 'r1', 'tool-calls'),
            interactionOpened(
                't1',
                'i1',
                { callId: 'c1' },
                {
                    kind: 'question',
                    prompt: 'Which chain?',
                    options: [
                        { id: 'eth', label: 'Ethereum' },
                        { id: 'base', label: 'Base' },
                    ],
                    allowFreeform: true,
                },
            ),
            turnPaused('t1', ['i1']),
        );
}

describe('hasStreamPositions', () => {
    it('accepts v27 events and refuses ones saved by eve < 1.0', () => {
        expect(hasStreamPositions(pausedOnQuestion().events)).toBe(true);
        expect(hasStreamPositions([{ type: 'turn.started', data: {}, meta: { id: 'e', at: 'x' } }])).toBe(false);
        expect(hasStreamPositions([])).toBe(true);
    });
});

describe('coveredStreamIndex', () => {
    it('is the line after the last complete one', () => {
        const { events } = pausedOnQuestion();
        expect(coveredStreamIndex(events)).toBe(3);
        expect(coveredStreamIndex(events.slice(0, -1))).toBe(2);
        expect(coveredStreamIndex([])).toBe(0);
    });

    it('matches the cursor eve reports once it hydrates the events', () => {
        const { events } = pausedOnQuestion();
        const store = new SessionStore({
            baseUrl: 'http://agent.invalid',
            initialEvents: events,
            initialSession: { sessionId: 's1', streamIndex: 99 },
        });
        expect(store.snapshot.session?.streamIndex).toBe(coveredStreamIndex(events));
    });
});

describe('toAgentTurnStatus', () => {
    const view = foldHistory(pausedOnQuestion().events);

    it('reads a turn paused on a person as still streaming, and idle as ready', () => {
        expect(toAgentTurnStatus({ status: 'idle', view, error: undefined })).toBe('streaming');
        const settled = foldHistory(
            sessionStream()
                .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
                .commit(...turnSettled('t1', 'd1')).events,
        );
        expect(toAgentTurnStatus({ status: 'idle', view: settled, error: undefined })).toBe('ready');
        expect(isSettled({ status: 'idle', view: settled })).toBe(true);
        expect(isSettled({ status: 'idle', view })).toBe(false);
    });

    it('maps busy before the turn starts to submitted, and keeps resuming and errors', () => {
        const empty = foldHistory([]);
        expect(toAgentTurnStatus({ status: 'busy', view: empty, error: undefined })).toBe('submitted');
        expect(toAgentTurnStatus({ status: 'resuming', view, error: undefined })).toBe('resuming');
        expect(toAgentTurnStatus({ status: 'idle', view: empty, error: new Error('x') })).toBe('error');
    });
});

describe('pendingInteractions', () => {
    it('lists the question the active turn is paused on', () => {
        const pending = pendingInteractions(foldHistory(pausedOnQuestion().events));
        expect(pending.map((interaction) => [interaction.interactionId, interaction.request.kind])).toEqual([
            ['i1', 'question'],
        ]);
    });

    it('projects that question as an ask_question card waiting for its answer', () => {
        const { events } = pausedOnQuestion();
        const part = projectChatMessages(conversationOf(events).messages, events)
            .flatMap((message) => message.parts)
            .find((candidate) => candidate.type === 'dynamic-tool');
        expect(part).toMatchObject({
            toolName: 'ask_question',
            state: 'approval-requested',
            toolMetadata: { eve: { inputRequest: { kind: 'question', requestId: 'i1', allowFreeform: true } } },
        });
    });
});

describe('toActivityEvents', () => {
    it('times calls and thinking blocks under the event names the timeline reads', () => {
        const { events } = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'price?'))
            .commit(...modelRun('t1', 'r1'))
            .progress(contentDelta('t1', 'r1', 'p0', 'think', 'reasoning'))
            .commit(
                content('t1', 'r1', 'p0', 'thinking', 'reasoning', 'narration'),
                callRequested('t1', 'r1', 'c1', 'crypto_quotes_latest', { symbol: 'BTC' }),
                modelSettled('t1', 'r1', 'tool-calls'),
            )
            .commit(callStarted('t1', 'c1'))
            .commit(callSettled('t1', 'c1', 'completed', { output: { price: 1 } }));
        const messages = projectChatMessages(conversationOf(events).messages, events);
        expect(toActivityEvents(events, messages).map((event) => [event.type, event.data])).toEqual([
            ['reasoning.appended', { turnId: 't1', stepIndex: 0 }],
            ['reasoning.completed', { turnId: 't1', stepIndex: 0 }],
            ['actions.requested', { actions: [{ callId: 'c1' }] }],
            ['action.result', { result: { callId: 'c1' } }],
        ]);
    });
});

describe('canHydrate', () => {
    it('accepts a stream eve can read', () => {
        expect(canHydrate(pausedOnQuestion().events)).toBe(true);
        expect(canHydrate([])).toBe(true);
    });

    it('refuses events eve would throw on while the chat mounts', () => {
        const { events } = pausedOnQuestion();
        // Saved by eve < 1.0: no stream position.
        expect(canHydrate([{ type: 'turn.started', data: {}, meta: { id: 'e', at: 'x' } }])).toBe(false);
        // From an agent on a newer eve: an event type this client does not know.
        const unknown = {
            type: 'turn.reshaped',
            data: {},
            meta: { position: { line: 99, index: 0 }, at: 'x', endOfLine: true },
        };
        expect(canHydrate([...events, unknown])).toBe(false);
        // A line cursor (`meta.next`) on an event that does not end its line.
        const last = events.at(-1)!;
        const openNext = { ...last, meta: { ...last.meta, endOfLine: false, next: last.meta.position.line + 1 } };
        expect(canHydrate([...events.slice(0, -1), openNext])).toBe(false);
    });
});
