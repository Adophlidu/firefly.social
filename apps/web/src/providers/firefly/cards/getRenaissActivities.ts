import type { RenaissActivitiesResponse } from '@dimensiondev/renaiss/types';

import { renaissGet } from '#/providers/firefly/cards/renaissRequest.js';

/** Cursor-paginated; `limit` is capped at 50 by the backend. */
export function getRenaissActivities(safe: string, options?: { filter?: string; limit?: number; cursor?: string }) {
    return renaissGet<RenaissActivitiesResponse>('users/:safe/activities', {
        safe,
        filter: options?.filter ?? 'all',
        limit: options?.limit ? Math.min(options.limit, 50) : undefined,
        cursor: options?.cursor,
    });
}
