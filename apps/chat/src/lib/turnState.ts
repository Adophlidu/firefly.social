import { type AgentTurnStatus, isComposerSendBlocked, type TurnActivityMessage } from '@dimensiondev/ui/turnActivity';
import type { Interaction } from 'eve/events';

/** The one question a turn is paused on, keyed the way the cards key it. */
export interface PendingQuestion {
    /** eve 1.0's interaction id; the cards and `answerFromComposer` call it the request id. */
    requestId: string;
    allowFreeform?: boolean;
    options?: ReadonlyArray<{ id: string; label: string }>;
}

interface TurnStateInput {
    /** `toAgentTurnStatus(agent)`: eve's status in the terms the shared components use. */
    status: AgentTurnStatus;
    activeTurnId: string | undefined;
    /** `pendingInteractions(agent.view)`: what the active turn is paused on. */
    waitingInputs: readonly Interaction[];
    lastMessage: TurnActivityMessage | undefined;
    /** A last row Stop released while it still read `streaming`. */
    releasedStreamingMessageId: string | null;
}

export interface TurnState {
    isWaitingOnInput: boolean;
    pendingQuestion: PendingQuestion | undefined;
    isSendBlocked: boolean;
    isQuietResume: boolean;
    isBusy: boolean;
    /** A quiet resume still rejects a send, without a turn the person can stop. */
    isSendLocked: boolean;
    /** The status the thread renders: a quiet resume shows as ready, any other resume as streaming. */
    displayStatus: AgentTurnStatus;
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
    // An approval or a question pauses its turn (`turn.paused`) rather than
    // ending it, so the turn reads as streaming until the person acts, but the
    // composer stays usable: typing is how a question is answered, and a
    // message that matches no option cancels a pending approval and reaches
    // the model instead. The server routes it either way.
    const isWaitingOnInput = waitingInputs.length > 0;
    // The one question the turn is holding on, if that is what it holds on.
    // Text typed into the composer then is that question's answer, and has to
    // go out as one: sent as a message, the server consumes it as the answer
    // and never echoes it back, so the optimistic bubble would wait forever.
    const only = waitingInputs.length === 1 ? waitingInputs[0] : undefined;
    const pendingQuestion =
        only?.request.kind === 'question'
            ? {
                  requestId: only.interactionId,
                  allowFreeform: only.request.allowFreeform,
                  options: only.request.options,
              }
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
