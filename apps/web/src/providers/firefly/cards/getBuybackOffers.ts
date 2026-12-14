import type { BuybackOffer, BuybackOffersResponse } from '@dimensiondev/renaiss/types';

import { renaissGet } from '#/providers/firefly/cards/renaissRequest.js';

/** Cards still inside their buyback window; the list comes back under `offers` (older: `items`). */
export async function getBuybackOffers(safe: string, options?: { limit?: number; offset?: number }) {
    const response = await renaissGet<BuybackOffersResponse | null>('gacha/buyback/offers', {
        walletAddress: safe,
        limit: options?.limit,
        offset: options?.offset,
    });
    const offers: BuybackOffer[] = response?.offers ?? response?.items ?? [];
    return { offers, pagination: response?.pagination };
}
