import { TweetUnavailableError } from '#/constants/error.js';

/**
 * True when the error is a TweetUnavailableError, or an attemptUntil AggregateError
 * hiding one (e.g. Nitter can't see a protected account's post and the official
 * provider fails without a session). Also matches by name, since an error rethrown
 * through a 'use cache' boundary may lose its class.
 */
export function hasTweetUnavailableError(error: unknown): boolean {
    if (error instanceof TweetUnavailableError) return true;
    if (error instanceof Error && error.name === 'TweetUnavailableError') return true;
    if (error instanceof AggregateError) return error.errors.some(hasTweetUnavailableError);
    return false;
}
