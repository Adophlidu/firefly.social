import { AccountSuspendedError } from '#/constants/error.js';

/**
 * True when the error is an AccountSuspendedError, or an attemptUntil AggregateError
 * hiding one (nitter returns suspended while the official API answers Unauthorized).
 * Also matches by name, since an error rethrown through a 'use cache' boundary may
 * lose its class.
 */
export function hasAccountSuspendedError(error: unknown): boolean {
    if (error instanceof AccountSuspendedError) return true;
    if (error instanceof Error && error.name === 'AccountSuspendedError') return true;
    if (error instanceof AggregateError) return error.errors.some(hasAccountSuspendedError);
    return false;
}
