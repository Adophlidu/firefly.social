import { queryClient } from '#/configs/queryClient.js';
import { CARDS_QUERY_KEYS } from '#/constants/cards.js';

/**
 * Refetches the buyback offers of every account: a tier that ran out on screen is followed by the
 * next (lower) tier of the same offer, which only the backend knows.
 */
export function refreshBuybackOffers() {
    void queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEYS.offersAll() });
}
