import { conversation, type SessionView } from 'eve/events';

export interface TurnFailure {
    readonly turnId: string;
    readonly code: string;
    readonly message: string;
}

/**
 * The failure of the conversation's latest turn, while it is still the latest.
 * A failed turn (a model call refused before any output, say) can leave no
 * assistant row, so the thread would show nothing. A `/clear` after it starts
 * a new conversation and drops it.
 */
export function findTrailingTurnFailure(view: SessionView): TurnFailure | undefined {
    const latest = conversation(view).at(-1);
    if (latest?.outcome !== 'failed') return undefined;
    return {
        turnId: latest.turnId,
        code: latest.error?.code ?? 'turn_failed',
        message: latest.error?.message ?? 'The turn failed.',
    };
}

/** An `Error` for a failure, named by its code like eve's own turn failures. */
export function turnFailureError(failure: Pick<TurnFailure, 'code' | 'message'>): Error {
    const error = new Error(failure.message);
    error.name = failure.code;
    return error;
}
