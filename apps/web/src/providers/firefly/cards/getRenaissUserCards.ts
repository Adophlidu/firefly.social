import type { RenaissOwnedCard, RenaissOwnedCardsResponse } from '@dimensiondev/renaiss/types';

import { renaissGet } from '#/providers/firefly/cards/renaissRequest.js';

/** Cards the hosted EOA holds (cards still in their buyback window are listed by `getBuybackOffers`). */
export async function getRenaissUserCards(safe: string, options?: { limit?: number; offset?: number }) {
    const response = await renaissGet<RenaissOwnedCardsResponse | null>('users/:safe/cards', {
        safe,
        limit: options?.limit,
        offset: options?.offset,
    });
    const cards: RenaissOwnedCard[] = response?.collection ?? response?.cards ?? response?.items ?? [];
    return { cards, pagination: response?.pagination };
}
