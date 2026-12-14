import type { PackContentsResponse } from '@dimensiondev/renaiss/types';

import { renaissGet } from '#/providers/firefly/cards/renaissRequest.js';

/** Served from a backend cache that can be empty; an empty list must not block pulling. */
export function getCardPackContents(slug: string, options?: { tier?: string; limit?: number; offset?: number }) {
    return renaissGet<PackContentsResponse>('gacha/packs/:slug/contents', {
        slug,
        tier: options?.tier,
        limit: options?.limit,
        offset: options?.offset,
    });
}
