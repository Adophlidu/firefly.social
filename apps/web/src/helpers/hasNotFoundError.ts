import { NotFoundError } from '@dimensiondev/utils/error';

import { FetchError } from '#/constants/error.js';

/**
 * True when the error is a NotFoundError, or an attemptUntil AggregateError
 * hiding one (e.g. "The tweet not found with id: …" wrapped with the
 * NotImplementedError of the other provider). Also matches by name, since an
 * error rethrown through a 'use cache' boundary may lose its class.
 *
 * Firefly hub 404s arrive as FetchError before providers can map them; treat
 * those the same way channel lookups already do via isChannelNotFoundError.
 */
export function hasNotFoundError(error: unknown): boolean {
    if (error instanceof NotFoundError) return true;
    if (error instanceof Error && error.name === 'NotFoundError') return true;
    if (error instanceof FetchError && error.status === 404) return true;
    if (error instanceof AggregateError) return error.errors.some(hasNotFoundError);
    return false;
}
