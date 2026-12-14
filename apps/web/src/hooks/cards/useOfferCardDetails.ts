import {
    applyOfferCardDetails,
    getOfferCardDetailTokenIds,
    type OfferCardDetailState,
} from '@dimensiondev/renaiss/mergeOfferCardDetail';
import type { BuybackOffer, RenaissCardDetail } from '@dimensiondev/renaiss/types';
import { type QueryObserverResult, useQueries } from '@tanstack/react-query';
import { useMemo } from 'react';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { getCard } from '#/providers/firefly/cards/getCard.js';

/** A card's name and images do not change; keep the fetched detail for the session. */
const CARD_DETAIL_STALE_TIME = 1000 * 60 * 30;

// Module level, so `useQueries` keeps the combined result stable between renders.
function combineDetails(results: Array<QueryObserverResult<RenaissCardDetail>>): OfferCardDetailState[] {
    return results.map((result) => ({ detail: result.data?.collectible, isPending: result.isPending }));
}

/**
 * Buyback offers with the card fields the v2 offers leave out (name, set, number, images) filled
 * from `GET cards/:tokenId`, one shared query per card, only for offers that miss them.
 * `pendingTokenIds` holds the cards whose detail is still loading.
 */
export function useOfferCardDetails(offers: readonly BuybackOffer[]) {
    const tokenIds = useMemo(() => getOfferCardDetailTokenIds(offers), [offers]);

    const details = useQueries({
        queries: tokenIds.map((tokenId) => ({
            queryKey: CARDS_QUERY_KEYS.card(tokenId),
            queryFn: () => getCard(tokenId),
            staleTime: CARD_DETAIL_STALE_TIME,
            retry: 1,
        })),
        combine: combineDetails,
    });

    return useMemo(() => applyOfferCardDetails(offers, tokenIds, details), [offers, tokenIds, details]);
}
