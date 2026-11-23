import type { ChatAuthorizationPart, ChatMessage, ChatToolPart } from '@dimensiondev/ui/chatToolTypes';
import { resolveInputAnswer } from '@dimensiondev/ui/resolveInputAnswer';
import { conversationOf, type EveMessage, SessionStore } from 'eve/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    createChatMessageProjector,
    isFailedSubmission,
    latestConversationIndex,
    projectChatMessages,
    setPendingOptimisticUserTurn,
    toChatMessage,
} from '#/lib/chatMessages.js';
import { getRegenerateTurn } from '#/lib/regenerate.js';
import { toActivityEvents } from '#/lib/sessionEvents.js';
import {
    callRequested,
    callSettled,
    callStarted,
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

afterEach(() => {
    setPendingOptimisticUserTurn(null);
});

const APPROVAL_REQUEST = {
    kind: 'approval',
    prompt: 'Approve tool call: firefly_wallet_sign_message',
    options: [
        { id: 'approve', label: 'Approve' },
        { id: 'deny', label: 'Deny' },
    ],
    display: 'confirmation',
};

/** A turn that called `firefly_wallet_sign_message` and paused on its approval. */
function pausedOnApproval() {
    return sessionStream()
        .commit(sessionStarted(), ...userMessage('t1', 'd1', 'sign it'))
        .commit(...modelRun('t1', 'r1'))
        .commit(
            callRequested('t1', 'r1', 'c1', 'firefly_wallet_sign_message', { message: '0x6869' }),
            modelSettled('t1', 'r1', 'tool-calls'),
            interactionOpened('t1', 'i1', { callId: 'c1' }, APPROVAL_REQUEST),
            turnPaused('t1', ['i1']),
            { type: 'delivery.settled', data: { deliveryId: 'd1', outcome: 'awaiting-input', turnId: 't1' } },
        );
}

function chatMessages(events: Parameters<typeof conversationOf>[0] & readonly unknown[]): readonly ChatMessage[] {
    return projectChatMessages(conversationOf(events).messages, events as never);
}

function toolPart(messages: readonly ChatMessage[]): ChatToolPart {
    const part = messages.flatMap((message) => message.parts).find((candidate) => candidate.type === 'dynamic-tool');
    if (part?.type !== 'dynamic-tool') throw new Error('no tool part');
    return part;
}

describe('toChatMessage', () => {
    it('maps a call paused on its approval to an approval-requested card keyed by the interaction', () => {
        const part = toolPart(chatMessages(pausedOnApproval().events));
        expect(part).toMatchObject({
            type: 'dynamic-tool',
            toolCallId: 'c1',
            toolName: 'firefly_wallet_sign_message',
            state: 'approval-requested',
            input: { message: '0x6869' },
            approval: { id: 'i1' },
            toolMetadata: {
                eve: {
                    kind: 'tool-call',
                    name: 'firefly_wallet_sign_message',
                    inputRequest: {
                        kind: 'tool-approval',
                        requestId: 'i1',
                        prompt: 'Approve tool call: firefly_wallet_sign_message',
                        options: APPROVAL_REQUEST.options,
                        action: { toolName: 'firefly_wallet_sign_message', input: { message: '0x6869' } },
                    },
                },
            },
        });
        expect(part.toolMetadata?.eve?.inputResponse).toBeUndefined();
    });

    it('maps an approved and completed call to output-available with the answer', () => {
        const stream = pausedOnApproval()
            .commit(
                { type: 'delivery.admitted', data: { deliveryId: 'd2', source: { channel: 'eve' } } },
                {
                    type: 'response.submitted',
                    scope: { turnId: 't1' },
                    data: { responseId: 'res1', interactionId: 'i1', deliveryId: 'd2', value: { optionId: 'approve' } },
                },
                { type: 'response.admitted', scope: { turnId: 't1' }, data: { responseId: 'res1' } },
            )
            .commit(
                { type: 'response.settled', scope: { turnId: 't1' }, data: { responseId: 'res1', outcome: 'applied' } },
                interactionSettled('t1', 'i1', 'accepted', { response: { optionId: 'approve' } }),
                {
                    type: 'call.started',
                    scope: { turnId: 't1' },
                    data: { callId: 'c1', clearedBy: { interactionId: 'i1' } },
                },
                { type: 'delivery.settled', data: { deliveryId: 'd2', outcome: 'handled', turnId: 't1' } },
            )
            .commit(callSettled('t1', 'c1', 'completed', { output: { signature: '0xabc' } }));
        const part = toolPart(chatMessages(stream.events));
        expect(part.state).toBe('output-available');
        expect(part.output).toEqual({ signature: '0xabc' });
        expect(part.approval).toEqual({ id: 'i1', approved: true });
    });

    it('maps a declined approval to output-denied', () => {
        const stream = pausedOnApproval().commit(
            interactionSettled('t1', 'i1', 'declined'),
            callSettled('t1', 'c1', 'rejected', { error: { code: 'TOOL_EXECUTION_DENIED', message: 'Denied.' } }),
        );
        const part = toolPart(chatMessages(stream.events));
        expect(part.state).toBe('output-denied');
        expect(part.approval).toMatchObject({ id: 'i1', approved: false });
    });

    it('maps a failed call to output-error with its message', () => {
        const stream = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'price?'))
            .commit(...modelRun('t1', 'r1'))
            .commit(callRequested('t1', 'r1', 'c1', 'crypto_quotes_latest', { symbol: 'BTC' }), callStarted('t1', 'c1'))
            .commit(callSettled('t1', 'c1', 'failed', { error: { code: 'UPSTREAM', message: 'CMC is down' } }));
        const part = toolPart(chatMessages(stream.events));
        expect(part).toMatchObject({
            state: 'output-error',
            errorText: 'CMC is down',
            toolName: 'crypto_quotes_latest',
        });
    });

    it('names a skill load eve__skill with the skill in its input', () => {
        const stream = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'report'))
            .commit(...modelRun('t1', 'r1'))
            .commit(callRequested('t1', 'r1', 'c1', 'price-report', {}, 'skill'), callStarted('t1', 'c1'));
        const part = toolPart(chatMessages(stream.events));
        expect(part).toMatchObject({
            toolName: 'eve__skill',
            input: { name: 'price-report' },
            toolMetadata: { eve: { kind: 'load-skill', name: 'price-report' } },
        });
    });

    it('names a user skill load by its bare name', () => {
        const stream = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'split this pdf'))
            .commit(...modelRun('t1', 'r1'))
            .commit(callRequested('t1', 'r1', 'c1', 'skills__pdf', {}, 'skill'), callStarted('t1', 'c1'));
        const part = toolPart(chatMessages(stream.events));
        expect(part).toMatchObject({ toolName: 'eve__skill', input: { name: 'pdf' } });
    });

    it('reads a sign-in the person stopped as declined, not as completed', () => {
        const stream = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'my todoist tasks'))
            .commit(...modelRun('t1', 'r1'))
            .commit(callRequested('t1', 'r1', 'c1', 'todoist__find-tasks', {}), modelSettled('t1', 'r1', 'tool-calls'))
            .commit(
                interactionOpened(
                    't1',
                    'i1',
                    { callId: 'c1' },
                    {
                        kind: 'sign-in',
                        prompt: 'Connect Todoist',
                        signIn: { name: 'todoist', displayName: 'Todoist', url: 'https://todoist.com/oauth/authorize' },
                    },
                ),
                turnPaused('t1', ['i1']),
            )
            .commit(
                interactionSettled('t1', 'i1', 'interrupted', { reason: 'turn-cancelled' }),
                callSettled('t1', 'c1', 'interrupted', { reason: 'turn-cancelled' }),
                ...turnSettled('t1', 'd1', 'cancelled'),
            );
        const authorization = chatMessages(stream.events)
            .flatMap((message) => message.parts)
            .find((part): part is ChatAuthorizationPart => part.type === 'authorization');
        expect(authorization).toMatchObject({ state: 'completed', outcome: 'declined' });
    });

    it('maps a pending sign-in to a required authorization part carrying its url', () => {
        const stream = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'my okx balance'))
            .commit(...modelRun('t1', 'r1'))
            .commit(callRequested('t1', 'r1', 'c1', 'okx_cex_connect', {}), modelSettled('t1', 'r1', 'tool-calls'))
            .commit(
                interactionOpened(
                    't1',
                    'i1',
                    { callId: 'c1' },
                    {
                        kind: 'sign-in',
                        prompt: 'Connect OKX Exchange',
                        signIn: {
                            name: 'okx_cex',
                            displayName: 'OKX Exchange',
                            url: 'https://agent/eve/v1/connections/okx_cex/callback/tok',
                            instructions: 'Add your OKX API key on the settings page.',
                        },
                    },
                ),
                turnPaused('t1', ['i1']),
            );
        const messages = chatMessages(stream.events);
        const authorization = messages
            .flatMap((message) => message.parts)
            .find((part): part is ChatAuthorizationPart => part.type === 'authorization');
        expect(authorization).toMatchObject({
            type: 'authorization',
            name: 'okx_cex',
            displayName: 'OKX Exchange',
            state: 'required',
            authorization: { url: 'https://agent/eve/v1/connections/okx_cex/callback/tok' },
        });
    });

    it('keeps the projected object for an unchanged eve message', () => {
        const message: EveMessage = { id: 'm1', role: 'user', parts: [{ type: 'text', text: 'hi' }] };
        expect(toChatMessage(message)).toBe(toChatMessage(message));
    });
});

describe('session command rows', () => {
    it('puts /clear at the top of the conversation it started', () => {
        const stream = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hello'))
            .commit(...modelRun('t1', 'r1'))
            .commit(content('t1', 'r1', 'p1', 'Hi!'), modelSettled('t1', 'r1'), ...turnSettled('t1', 'd1'));
        const [started, settled] = contextChange('x1', 'clear', 'dc');
        stream.commit(...started!).commit(...settled!);
        expect(chatMessages(stream.events).map((message) => message.id)).toEqual(['command:clear:x1']);

        stream.commit(...userMessage('t2', 'd2', 'again'));
        expect(chatMessages(stream.events).map((message) => message.id)).toEqual(['command:clear:x1', 'd2:user']);
    });

    it('places a manual /compact before the first turn after it, and skips one inside a turn', () => {
        const stream = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hello'))
            .commit(...modelRun('t1', 'r1'))
            .commit(content('t1', 'r1', 'p1', 'Hi!'), modelSettled('t1', 'r1'), ...turnSettled('t1', 'd1'));
        const [started, settled] = contextChange('x1', 'compaction', 'dc');
        stream.commit(...started!).commit(...settled!);
        stream
            .commit(...userMessage('t2', 'd2', 'more', { follows: 't1' }))
            .commit({
                type: 'context.started',
                scope: { changeId: 'x2' },
                data: { changeId: 'x2', kind: 'compaction', turnId: 't2', trigger: { inputTokens: 100 } },
            })
            .commit({
                type: 'context.settled',
                scope: { changeId: 'x2' },
                data: { changeId: 'x2', kind: 'compaction', outcome: 'completed' },
            });

        expect(chatMessages(stream.events).map((message) => message.id)).toEqual([
            'd1:user',
            't1:assistant',
            'command:compact:x1',
            'd2:user',
        ]);
    });
});

describe('createChatMessageProjector', () => {
    const optimistic = (status: 'submitted' | 'complete' | 'failed', parts: EveMessage['parts']): EveMessage => ({
        id: 'optimistic:sub-1:user',
        role: 'user',
        parts,
        metadata: { status, ...(status === 'submitted' ? { optimistic: true } : { turnId: 't1' }) },
    });

    it('shows the stashed file parts on the optimistic row instead of the [file] summary', () => {
        const project = createChatMessageProjector();
        setPendingOptimisticUserTurn({
            text: 'what is this?',
            files: [{ mediaType: 'image/png', url: 'blob:preview', filename: 'shot.png', size: 12 }],
        });
        const [row] = project(
            [optimistic('submitted', [{ type: 'text', text: 'what is this?\n[file: shot.png]' }])],
            [],
        );
        expect(row?.parts).toEqual([
            { type: 'text', text: 'what is this?' },
            { type: 'file', mediaType: 'image/png', url: 'blob:preview', filename: 'shot.png', size: 12 },
        ]);
    });

    it('keeps the local preview urls once the server confirms the row, and frees the slot', () => {
        const project = createChatMessageProjector();
        setPendingOptimisticUserTurn({
            text: '',
            files: [{ mediaType: 'image/png', url: 'blob:shot', filename: 'shot.png' }],
        });
        project([optimistic('submitted', [{ type: 'text', text: '[file: shot.png]' }])], []);
        const [confirmed] = project(
            [
                optimistic('complete', [
                    {
                        type: 'file',
                        mediaType: 'image/png',
                        filename: 'shot.png',
                        url: 'https://agent.example/api/artifacts/art-1/content?version=1',
                    },
                ]),
            ],
            [],
        );
        expect(confirmed?.parts).toEqual([
            { type: 'file', mediaType: 'image/png', filename: 'shot.png', url: 'blob:shot' },
        ]);

        const next: EveMessage = {
            id: 'optimistic:sub-2:user',
            role: 'user',
            parts: [{ type: 'text', text: 'plain text' }],
            metadata: { status: 'submitted', optimistic: true },
        };
        expect(project([next], []).at(0)?.parts).toEqual([{ type: 'text', text: 'plain text' }]);
    });

    it('keeps file parts on a failed row', () => {
        const project = createChatMessageProjector();
        setPendingOptimisticUserTurn({
            text: 'what is this?',
            files: [{ mediaType: 'image/png', url: 'blob:preview', filename: 'shot.png' }],
        });
        project([optimistic('submitted', [{ type: 'text', text: 'what is this?\n[file: shot.png]' }])], []);
        const [failed] = project(
            [optimistic('failed', [{ type: 'text', text: 'what is this?\n[file: shot.png]' }])],
            [],
        );
        expect(failed?.parts).toEqual([
            { type: 'text', text: 'what is this?' },
            { type: 'file', mediaType: 'image/png', url: 'blob:preview', filename: 'shot.png', size: undefined },
        ]);
    });
});

describe('reasoning order', () => {
    /**
     * As eve 1.0 records it: a run's reasoning completes when the run settles,
     * after the calls it made. Two tool steps, then the answer.
     */
    function thoughtThenCalled(withDeltas: boolean) {
        const stream = sessionStream().commit(sessionStarted(), ...userMessage('t1', 'd1', 'BTC and ETH?'));
        for (const [step, run, call, name] of [
            [0, 'r1', 'c1', 'crypto_quotes_latest'],
            [1, 'r2', 'c2', 'crypto_price_history'],
        ] as const) {
            stream.commit(...modelRun('t1', run));
            if (withDeltas) stream.progress(contentDelta('t1', run, `${run}.0`, 'thinking', 'reasoning'));
            stream
                .commit(callRequested('t1', run, call, name, { step }))
                .commit(
                    content('t1', run, `${run}.0`, `thought ${step}`, 'reasoning', 'narration'),
                    modelSettled('t1', run, 'tool-calls'),
                )
                .commit(callStarted('t1', call))
                .commit(callSettled('t1', call, 'completed', { output: { ok: true } }));
        }

        return stream
            .commit(...modelRun('t1', 'r3'))
            .commit(content('t1', 'r3', 'r3.0', 'Both are up.'), modelSettled('t1', 'r3'), ...turnSettled('t1', 'd1'));
    }

    const shape = (messages: readonly ChatMessage[]) =>
        messages
            .filter((message) => message.role === 'assistant')
            .flatMap((message) => message.parts)
            .map((part) => (part.type === 'dynamic-tool' ? `tool:${part.toolCallId}` : `${part.type}`));

    it("puts a step's reasoning above the calls it made, though eve completes it after them", () => {
        const { events } = thoughtThenCalled(true);
        // What eve projects on its own.
        expect(
            conversationOf(events)
                .messages.filter((message) => message.role === 'assistant')
                .flatMap((message) => message.parts)
                .map((part) => (part.type === 'tool' ? `tool:${part.callId}` : part.type)),
        ).toEqual(['tool:c1', 'reasoning', 'tool:c2', 'reasoning', 'text']);
        expect(shape(chatMessages(events))).toEqual(['reasoning', 'tool:c1', 'reasoning', 'tool:c2', 'text']);
    });

    it('keeps reasoning above the call while the turn is paused on its approval', () => {
        const stream = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'sign it'))
            .commit(...modelRun('t1', 'r1'))
            .progress(contentDelta('t1', 'r1', 'r1.0', 'should sign', 'reasoning'))
            .commit(callRequested('t1', 'r1', 'c1', 'firefly_wallet_sign_message', { message: '0x6869' }))
            .commit(
                content('t1', 'r1', 'r1.0', 'should sign', 'reasoning', 'narration'),
                modelSettled('t1', 'r1', 'tool-calls'),
                interactionOpened('t1', 'i1', { callId: 'c1' }, APPROVAL_REQUEST),
                turnPaused('t1', ['i1']),
            );
        expect(shape(chatMessages(stream.events))).toEqual(['reasoning', 'tool:c1']);
    });

    it('times the thinking up to the first call, and before it in the activity events', () => {
        for (const withDeltas of [true, false]) {
            const { events } = thoughtThenCalled(withDeltas);
            const activity = toActivityEvents(events, chatMessages(events));
            expect(activity.map((event) => event.type)).toEqual([
                'reasoning.appended',
                'reasoning.completed',
                'actions.requested',
                'action.result',
                'reasoning.appended',
                'reasoning.completed',
                'actions.requested',
                'action.result',
            ]);
            const firstCall = activity.find((event) => event.type === 'actions.requested');
            const thought = activity.find((event) => event.type === 'reasoning.completed');
            expect(thought?.meta?.at).toBe(firstCall?.meta?.at);
            expect(thought?.data).toEqual({ turnId: 't1', stepIndex: 0 });
        }
    });
});

describe('failed submissions', () => {
    const failedSend = (id: string, text: string): EveMessage => ({
        id,
        role: 'user',
        parts: [{ type: 'text', text }],
        metadata: { optimistic: true, status: 'failed' },
    });

    it('shows a failed send only until the next send replaces it, as eve 0.80 did', () => {
        const { events } = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
            .commit(...turnSettled('t1', 'd1'));
        const thread = conversationOf(events).messages;
        const project = createChatMessageProjector();
        const failed = failedSend('optimistic:sub-1:user', 'Q2 (402)');

        const afterFailure = project([...thread, failed], events);
        expect(afterFailure.map((message) => message.id)).toEqual(['d1:user', 'optimistic:sub-1:user']);

        // eve keeps the failed submission and lists every turnless one after all turns.
        const retry: EveMessage = {
            id: 'optimistic:sub-2:user',
            role: 'user',
            parts: [{ type: 'text', text: 'Q2' }],
            metadata: { status: 'complete', turnId: 't2' },
        };
        const reply: EveMessage = {
            id: 't2:assistant',
            role: 'assistant',
            parts: [{ type: 'text', text: 'A2', state: 'done' }],
            metadata: { status: 'complete', turnId: 't2' },
        };
        const afterRetry = project([...thread, retry, reply, failed], events);
        expect(afterRetry.map((message) => message.id)).toEqual(['d1:user', 'optimistic:sub-2:user', 't2:assistant']);
    });

    it('keeps the controls, regenerate and the composer on the reply above a failed send', () => {
        const reply: ChatMessage = {
            id: 't1:assistant',
            role: 'assistant',
            parts: [{ type: 'text', text: 'A1', state: 'done' }],
            metadata: { status: 'complete', turnId: 't1' },
        };
        const messages: ChatMessage[] = [
            {
                id: 'd1:user',
                role: 'user',
                parts: [{ type: 'text', text: 'Q1' }],
                metadata: { status: 'complete', turnId: 't1' },
            },
            reply,
            toChatMessage(failedSend('optimistic:sub-1:user', 'Q2')),
        ];
        expect(isFailedSubmission(messages[2]!)).toBe(true);
        expect(latestConversationIndex(messages)).toBe(1);
        expect(getRegenerateTurn(messages)).toMatchObject({ text: 'Q1', turnId: 't1' });
    });

    it("drops a failed send once a later one goes through, live through eve's store", async () => {
        const { events } = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
            .commit(...turnSettled('t1', 'd1'));
        let answer = () =>
            new Response(JSON.stringify({ ok: false, code: 'insufficient_credits', error: 'No credits.' }), {
                status: 402,
            });
        vi.stubGlobal('fetch', async (input: string | URL, init: RequestInit = {}) => {
            if ((init.method ?? 'GET') === 'GET') return new Promise<Response>(() => {});
            return answer();
        });
        const store = new SessionStore({
            baseUrl: 'http://agent.invalid',
            initialEvents: events,
            initialSession: { sessionId: 's1', streamIndex: 2 },
        });
        const project = createChatMessageProjector();
        await store.send({ message: 'Q2 (402)', turnPolicy: 'queue' }).catch(() => undefined);
        expect(project(store.snapshot.messages, store.snapshot.events).at(-1)?.metadata?.status).toBe('failed');

        answer = () => new Response(JSON.stringify({ ok: true, sessionId: 's1', deliveryId: 'd2' }), { status: 202 });
        await store.send({ message: 'Q2', turnPolicy: 'queue' }).catch(() => undefined);
        const ids = project(store.snapshot.messages, store.snapshot.events).map((message) => message.id);
        expect(store.snapshot.messages.some((message) => message.metadata?.status === 'failed')).toBe(true);
        expect(ids.filter((id) => id.startsWith('optimistic:'))).toHaveLength(1);
        store.newSession();
        vi.unstubAllGlobals();
    });
});

describe('withdrawn approvals', () => {
    it("never shows eve's internal reason code", () => {
        const stream = pausedOnApproval().commit(
            interactionSettled('t1', 'i1', 'withdrawn', { reason: 'superseded-by-message' }),
            callSettled('t1', 'c1', 'rejected', { reason: 'superseded-by-message' }),
        );
        const part = toolPart(chatMessages(stream.events));
        expect(part.state).toBe('output-denied');
        expect(part.approval?.reason).toBe('Tool execution was cancelled.');
        expect(resolveInputAnswer(part)).toBe('Tool execution was cancelled.');
        expect(JSON.stringify(part)).not.toContain('superseded-by-message');
    });
});
