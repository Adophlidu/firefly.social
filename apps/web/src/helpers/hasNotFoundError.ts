import { NotFoundError } from '@dimensiondev/utils/error';

/**
 * True when the error is a NotFoundError, or an attemptUntil AggregateError
 * hiding one (e.g. "The tweet not found with id: …" wrapped with the
 * NotImplementedError of the other provider). Also matches by name, since an
 * error rethrown through a 'use cache' boundary may lose its class.
 */
export function hasNotFoundError(error: unknown): boolean {
    if (error instanceof NotFoundError) return true;
    if (error instanceof Error && error.name === 'NotFoundError') return true;
    if (error instanceof AggregateError) return error.errors.some(hasNotFoundError);
    return false;
}
