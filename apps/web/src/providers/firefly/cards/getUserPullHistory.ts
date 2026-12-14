import type { RenaissUserPullHistoryResponse } from '@dimensiondev/renaiss/types';

import { renaissGet } from '#/providers/firefly/cards/renaissRequest.js';

/** Newest first; public, so no session is needed. */
export function getUserPullHistory(address: string, options?: { limit?: number; offset?: number }) {
    return renaissGet<RenaissUserPullHistoryResponse | null>('users/:address/pull-history', {
        address,
        limit: options?.limit,
        offset: options?.offset,
    });
}
