import type { CardPacksResponse, CardPackStage } from '@dimensiondev/renaiss/types';

import { renaissGet } from '#/providers/firefly/cards/renaissRequest.js';

export function getCardPacks(options?: { stage?: CardPackStage; limit?: number; offset?: number }) {
    return renaissGet<CardPacksResponse>('gacha/packs', {
        stage: options?.stage,
        limit: options?.limit,
        offset: options?.offset,
    });
}
