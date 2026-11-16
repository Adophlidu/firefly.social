import type { ConversationInput, ConversationState, InputRequest } from 'eve/client';
import { describe, expect, it } from 'vitest';

import { deriveTurnState, waitingInputsOf } from '#/lib/turnState.js';

function input(kind: InputRequest['kind'], requestId: string, turnId = 'turn-1'): ConversationInput {
    return {
        request: {
            kind,
            requestId,
            prompt: 'Pick one',
            action: { kind: 'tool-call', callId: `call-${requestId}`, toolName: 'ask', input: {} },
        },
        turnId,
        stepIndex: 0,
        status: 'open',
    };
}

function conversation(overrides: Partial<ConversationState>): ConversationState {
    return { messages: [], turns: {}, inputs: {}, tasks: {}, agents: {}, ...overrides } as ConversationState;
}

const settledReply = { id: 'a-1', role: 'assistant', parts: [], metadata: { status: 'complete' } };
const streamingReply = { id: 'a-1', role: 'assistant', parts: [], metadata: { status: 'streaming' } };

const base = {
    status: 'ready' as const,
    activeTurnId: undefined,
    waitingInputs: [],
    lastMessage: settledReply,
    releasedStreamingMessageId: null,
};

describe('deriveTurnState', () => {
    it('is idle on a settled thread', () => {
        expect(deriveTurnState(base)).toEqual({
            isWaitingOnInput: false,
            pendingQuestion: undefined,
            isSendBlocked: false,
            isQuietResume: false,
            isBusy: false,
            isSendLocked: false,
            displayStatus: 'ready',
        });
    });

    it('is busy while a turn streams', () => {
        const state = deriveTurnState({ ...base, status: 'streaming', activeTurnId: 'turn-1' });
        expect(state).toMatchObject({ isSendBlocked: true, isBusy: true, isSendLocked: false });
        expect(state.displayStatus).toBe('streaming');
    });

    it('keeps the composer open while the turn waits on a question, and exposes that question', () => {
        const question = input('question', 'req-1');
        const state = deriveTurnState({
            ...base,
            status: 'streaming',
            activeTurnId: 'turn-1',
            waitingInputs: [question],
        });
        expect(state).toMatchObject({ isWaitingOnInput: true, isSendBlocked: false, isBusy: false });
        expect(state.pendingQuestion).toBe(question.request);
    });

    it('has no pending question for an approval or for several open inputs', () => {
        const approval = deriveTurnState({ ...base, waitingInputs: [input('tool-approval', 'req-1')] });
        expect(approval.pendingQuestion).toBeUndefined();
        const several = deriveTurnState({
            ...base,
            waitingInputs: [input('question', 'req-1'), input('question', 'req-2')],
        });
        expect(several.pendingQuestion).toBeUndefined();
    });

    it('reads a resume onto a finished tail as idle but still locks sending', () => {
        const state = deriveTurnState({ ...base, status: 'resuming' });
        expect(state).toMatchObject({ isQuietResume: true, isSendBlocked: true, isBusy: false, isSendLocked: true });
        expect(state.displayStatus).toBe('ready');
    });

    it('reads a resume into an open turn as streaming', () => {
        const state = deriveTurnState({ ...base, status: 'resuming', activeTurnId: 'turn-1' });
        expect(state).toMatchObject({ isQuietResume: false, isBusy: true, isSendLocked: false });
        expect(state.displayStatus).toBe('streaming');
    });

    it('stays blocked on a last row that still reads streaming, until Stop releases that row', () => {
        expect(deriveTurnState({ ...base, lastMessage: streamingReply }).isBusy).toBe(true);
        expect(
            deriveTurnState({ ...base, lastMessage: streamingReply, releasedStreamingMessageId: 'a-1' }).isBusy,
        ).toBe(false);
        expect(
            deriveTurnState({ ...base, lastMessage: streamingReply, releasedStreamingMessageId: 'other' }).isBusy,
        ).toBe(true);
    });
});

describe('waitingInputsOf', () => {
    it('is empty unless the active turn is parked', () => {
        const open = input('question', 'req-1');
        expect(waitingInputsOf(conversation({ inputs: { 'req-1': open } }))).toEqual([]);
        expect(
            waitingInputsOf(
                conversation({
                    activeTurnId: 'turn-1',
                    turns: { 'turn-1': { turnId: 'turn-1', status: 'active' } },
                    inputs: { 'req-1': open },
                }),
            ),
        ).toEqual([]);
    });

    it("returns the parked turn's open inputs only", () => {
        const mine = input('question', 'req-1', 'turn-2');
        const earlier = input('question', 'req-0', 'turn-1');
        const inputs = waitingInputsOf(
            conversation({
                activeTurnId: 'turn-2',
                turns: { 'turn-2': { turnId: 'turn-2', status: 'active', waiting: true } },
                inputs: { 'req-0': earlier, 'req-1': mine },
            }),
        );
        expect(inputs.map((item) => item.request.requestId)).toEqual(['req-1']);
    });
});
