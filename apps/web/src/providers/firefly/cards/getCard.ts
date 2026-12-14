import type { RenaissCardDetail } from '@dimensiondev/renaiss/types';

import { renaissGet } from '#/providers/firefly/cards/renaissRequest.js';

export function getCard(tokenId: string) {
    return renaissGet<RenaissCardDetail>('cards/:tokenId', {
        tokenId,
        includeActivities: true,
        verbosePrice: true,
    });
}
