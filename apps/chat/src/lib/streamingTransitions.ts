type PostStreamingStatus = (sessionId: string, streaming: boolean) => void;

/**
 * The mini window's `streaming` reports: only real idle→busy and busy→idle transitions, since the
 * host takes every `false` for a finished turn (it clears the launcher's spinner and refreshes the
 * AI quota). A mount, or the session id arriving mid-turn, is no transition. `dispose` (on unmount)
 * reports `false` only when a turn was still running.
 */
export function createStreamingTransitionReporter(post: PostStreamingStatus) {
    let busy = false;
    let lastSessionId = '';

    return {
        update(sessionId: string, isBusy: boolean) {
            lastSessionId = sessionId;
            if (isBusy === busy) return;
            busy = isBusy;
            post(sessionId, isBusy);
        },
        dispose() {
            if (!busy) return;
            busy = false;
            post(lastSessionId, false);
        },
    };
}
