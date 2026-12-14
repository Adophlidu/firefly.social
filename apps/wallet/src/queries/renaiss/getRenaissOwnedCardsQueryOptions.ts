import { infiniteQueryOptions } from '@tanstack/react-query';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { getRenaissOwnedCards } from '#/providers/renaiss/renaissApi.js';

const PAGE_SIZE = 20;

/** Cards a hosted EOA holds, offset-paginated; disabled without a hosted EOA. */
export function getRenaissOwnedCardsQueryOptions(safe: string | null) {
    return infiniteQueryOptions({
        queryKey: CARDS_QUERY_KEYS.myCards(safe ?? undefined),
        queryFn: ({ pageParam }) => getRenaissOwnedCards(safe!, { limit: PAGE_SIZE, offset: pageParam }),
        initialPageParam: 0,
        getNextPageParam: (lastPage, _, lastOffset) =>
            lastPage.pagination?.hasMore && lastPage.cards.length ? lastOffset + lastPage.cards.length : undefined,
        enabled: !!safe,
    });
}
