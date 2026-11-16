import { isComposerSendBlocked, type TurnActivityMessage } from '@dimensiondev/ui/turnActivity';
import { type ConversationInput, type ConversationState, type InputRequest, openConversationInputs } from 'eve/client';
import type { UseEveAgentStatus } from 'eve/react';

/**
 * The inputs the active turn is parked on. An approval, a question or a
 * sign-in keeps its turn open (`turn.waiting`) rather than ending it.
 */
export function waitingInputsOf(conversation: ConversationState): readonly ConversationInput[] {
    const activeTurnId = conversation.activeTurnId;
    if (activeTurnId === undefined || conversation.turns[activeTurnId]?.waiting !== true) return [];
    return openConversationInputs(conversation).filter((input) => input.turnId === activeTurnId);
}

interface TurnStateInput {
    status: UseEveAgentStatus;
    activeTurnId: string | undefined;
    waitingInputs: readonly ConversationInput[];
    lastMessage: TurnActivityMessage | undefined;
    /** A last row Stop released while it still read `streaming`. */
    releasedStreamingMessageId: string | null;
}

export interface TurnState {
    isWaitingOnInput: boolean;
    pendingQuestion: InputRequest | undefined;
    isSendBlocked: boolean;
    isQuietResume: boolean;
    isBusy: boolean;
    /** A quiet resume still rejects a send, without a turn the person can stop. */
    isSendLocked: boolean;
    /** The status the thread renders: a quiet resume shows as ready, any other resume as streaming. */
    displayStatus: UseEveAgentStatus;
}

/** What the composer and the thread make of the agent's state. */
export function deriveTurnState({
    status,
    activeTurnId,
    waitingInputs,
    lastMessage,
    releasedStreamingMessageId,
}: TurnStateInput): TurnState {
    const isResuming = status === 'resuming';
    // A parked turn reads as streaming until the person acts, but the composer
    // stays usable: typing is how a question is answered, and a message that
    // matches no option cancels a pending approval and reaches the model
    // instead. The server routes it either way.
    const isWaitingOnInput = waitingInputs.length > 0;
    // The one question the turn is holding on, if that is what it holds on.
    // Text typed into the composer then is that question's answer, and has to
    // go out as one: sent as a message, the server consumes it as the answer
    // and never echoes it back, so the optimistic bubble would wait forever.
    const pendingQuestion =
        waitingInputs.length === 1 && waitingInputs[0]?.request.kind === 'question'
            ? waitingInputs[0].request
            : undefined;
    // eve rejects a send while it resumes, so sends queue until it settles.
    const isSendBlocked =
        !isWaitingOnInput && isComposerSendBlocked(status, lastMessage, isResuming, releasedStreamingMessageId);
    // Resuming onto a finished tail only checks for newer events; it reads as idle.
    const isQuietResume =
        isResuming &&
        activeTurnId === undefined &&
        !isComposerSendBlocked('ready', lastMessage, false, releasedStreamingMessageId);
    // A turn the person can stop is running.
    const isBusy = isSendBlocked && !isQuietResume;

    return {
        isWaitingOnInput,
        pendingQuestion,
        isSendBlocked,
        isQuietResume,
        isBusy,
        isSendLocked: isSendBlocked && !isBusy,
        displayStatus: isResuming ? (isQuietResume ? 'ready' : 'streaming') : status,
    };
}
