import { NotFoundError } from '@dimensiondev/utils/error';
import { timeout } from '@dimensiondev/utils/timeout';
import type { ResultAsync } from '@lens-protocol/client';

// Every Lens GraphQL call funnels through here. Lens has been flaky/slow lately, so cap
// each request at 3s instead of letting a stuck Lens API hang the caller (feeds,
// notifications, bookmarks, …). Callers already treat a rejection as "Lens unavailable".
const LENS_REQUEST_TIMEOUT = 3 * 1000;

export async function ensureLensResult<T, E>(asyncResult: ResultAsync<T, E>) {
    try {
        const result = await timeout(asyncResult, LENS_REQUEST_TIMEOUT, 'Lens API timeout');
        if (!result.isOk()) {
            throw result.error;
        }

        return result.value;
    } catch (error) {
        if (error instanceof Error && error.message.includes('Unknown post slug supplied')) {
            throw new NotFoundError(error.message);
        }
        throw error;
    }
}
