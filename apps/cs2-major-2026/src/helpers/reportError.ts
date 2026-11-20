/**
 * Browser fetch-failure messages (Chrome / Safari / Firefox) thrown as TypeError
 * when the network is unreachable.
 */
const NETWORK_ERROR_PATTERN = /^(Failed to fetch|Load failed|NetworkError when attempting to fetch resource\.)/;

/**
 * Expected outcomes, not bugs: signed-out token reads, gated activity endpoints
 * (a `(400)` from an activity endpoint before the campaign opens) and other
 * request-shaped rejections the UI already handles. 429/5xx still report.
 */
const EXPECTED_MESSAGE_PATTERNS = ['Unauthorized', 'Forbidden', 'No firefly state found', '(400)', '(401)', '(403)'];

/**
 * Gate for explicit capture sites — the tracker's `ignoredErrors` config only
 * covers its global handlers, not `captureException` calls.
 */
export function shouldReportError(error: unknown): boolean {
    if (!(error instanceof Error)) return true;

    if (error.name === 'AbortError') return false;
    if (error.message.includes('aborted') || error.message.includes('cancelled')) return false;

    // Skip fetch failures while the browser is offline: the user's connection is
    // not a bug. (Online "Failed to fetch" can be a real outage — keep reporting.)
    if (typeof navigator !== 'undefined' && !navigator.onLine && NETWORK_ERROR_PATTERN.test(error.message)) {
        return false;
    }

    return !EXPECTED_MESSAGE_PATTERNS.some((pattern) => error.message.includes(pattern));
}
