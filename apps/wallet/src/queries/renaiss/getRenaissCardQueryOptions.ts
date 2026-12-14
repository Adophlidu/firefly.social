import { queryOptions } from '@tanstack/react-query';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { getRenaissCard } from '#/providers/renaiss/renaissApi.js';

/** A card's name and images do not change; keep the fetched detail for the session. */
const CARD_DETAIL_STALE_TIME = 30 * 60 * 1_000;

/** A card's detail by `tokenId`; the collection reads it for the buyback offers that carry no card fields. */
export function getRenaissCardQueryOptions(tokenId: string) {
    return queryOptions({
        queryKey: CARDS_QUERY_KEYS.card(tokenId),
        queryFn: () => getRenaissCard(tokenId),
        staleTime: CARD_DETAIL_STALE_TIME,
        retry: 1,
    });
}
