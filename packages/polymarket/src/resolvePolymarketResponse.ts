import type { PolymarketResponse } from '#/types.js';

/** Unwraps a Polymarket REST response, throwing on the `{ error }` shape. */
export function resolvePolymarketResponse<T extends object>(response: PolymarketResponse<T>) {
    if ('error' in response) {
        throw new Error(response.error);
    }
    return response;
}
