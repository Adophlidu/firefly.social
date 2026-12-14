import type { PullHistoryResponse } from '@dimensiondev/renaiss/types';

import { renaissGet } from '#/providers/firefly/cards/renaissRequest.js';

export function getCardPackPullHistory(slug: string, options?: { limit?: number; offset?: number }) {
    return renaissGet<PullHistoryResponse>('gacha/packs/:slug/pull-history', {
        slug,
        limit: options?.limit,
        offset: options?.offset,
    });
}
