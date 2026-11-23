import type { Interaction } from 'eve/events';
import { describe, expect, it } from 'vitest';

import { deriveTurnState } from '#/lib/turnState.js';

function input(kind: 'question' | 'approval', interactionId: string, turnId = 'turn-1'): Interaction {
    return {
        interactionId,
        turnId,
        stepIndex: 0,
        status: 'open',
        request: {
            kind,
            prompt: 'Pick one',
            allowFreeform: kind === 'question',
            options: [{ id: 'yes', label: 'Yes' }],
        },
    } as unknown as Interaction;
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
        expect(state.pendingQuestion).toEqual({
            requestId: 'req-1',
            allowFreeform: true,
            options: [{ id: 'yes', label: 'Yes' }],
        });
    });

    it('has no pending question for an approval or for several open inputs', () => {
        const approval = deriveTurnState({ ...base, waitingInputs: [input('approval', 'req-1')] });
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
