import { isCancelledError } from '@tanstack/react-query';

/**
 * Error types that should be ignored (handled elsewhere or expected)
 */
const IGNORED_ERROR_NAMES = [
    'AbortError', // User-cancelled requests
    'ForbiddenError', // Handled by AuthGuard
    'FireflyUnauthorizedError', // Handled by the signed-out screen (global-error boundary)
    'SessionExpiredError', // Handled by session management
    'AccountSuspendedError', // Handled by SuspendedAccountFallback
    'TwitterAppCredentialRevokedError', // Handled by checkTwitterAppCredentialError (re-login prompt)
];

/**
 * Browser fetch-failure messages (Chrome / Safari / Firefox) thrown as TypeError
 * when the network is unreachable.
 */
const NETWORK_ERROR_PATTERN = /^(Failed to fetch|Load failed|NetworkError when attempting to fetch resource\.)/;

/**
 * Checks if error should be reported to exception tracker
 */
export function shouldReportQueryError(error: unknown): boolean {
    // A query cancelled by us (a session change cancels the viewer-scoped ones). Its message is
    // 'CancelledError' and its name 'Error', so the checks below do not catch it.
    if (isCancelledError(error)) return false;

    if (!(error instanceof Error)) return true;

    // Skip ignored error types
    if (IGNORED_ERROR_NAMES.includes(error.name)) {
        return false;
    }

    // Skip user-cancelled operations
    if (error.message.includes('aborted') || error.message.includes('cancelled')) {
        return false;
    }

    // Skip fetch failures while the browser is offline: the user's connection is
    // not a bug. (Online "Failed to fetch" can be a real outage — keep reporting.)
    if (typeof navigator !== 'undefined' && !navigator.onLine && NETWORK_ERROR_PATTERN.test(error.message)) {
        return false;
    }

    return true;
}
