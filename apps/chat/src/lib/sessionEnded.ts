/**
 * eve answers a send, an answer or a stream for a session that can no longer
 * take requests with HTTP 409: `session_not_active` (the session ended, or an
 * eve upgrade left it on a deployment that no longer runs), or
 * `session_stranded` in production. eve's client throws these as
 * `SessionNotActiveError` or `ClientSessionStrandedError`, and a request that
 * skips its parser as a plain `ClientError` with the same `code`.
 * `session_not_ready` is the retryable sibling and does not count.
 */
const ENDED_CODES = new Set(['session_not_active', 'session_stranded']);

function codeOf(error: unknown): string | undefined {
    if (typeof error !== 'object' || error === null || !('code' in error)) return undefined;
    return typeof error.code === 'string' ? error.code : undefined;
}

/** Whether a failed request means the thread can only be read from now on. */
export function isSessionEndedError(error: unknown): boolean {
    for (let current = error, depth = 0; current !== undefined && depth < 3; depth += 1) {
        const code = codeOf(current);
        if (code !== undefined) return ENDED_CODES.has(code);
        current = current instanceof Error ? current.cause : undefined;
    }

    return false;
}
