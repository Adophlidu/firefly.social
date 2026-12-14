import { infiniteQueryOptions } from '@tanstack/react-query';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { getBuybackOffers } from '#/providers/renaiss/renaissApi.js';

const PAGE_SIZE = 20;

/** Cards of a hosted EOA still inside their buyback window, offset-paginated; disabled without a hosted EOA. */
export function getBuybackOffersQueryOptions(safe: string | null) {
    return infiniteQueryOptions({
        queryKey: CARDS_QUERY_KEYS.offers(safe ?? undefined),
        queryFn: ({ pageParam }) => getBuybackOffers(safe!, { limit: PAGE_SIZE, offset: pageParam }),
        initialPageParam: 0,
        getNextPageParam: (lastPage, _, lastOffset) =>
            lastPage.pagination?.hasMore && lastPage.offers.length ? lastOffset + lastPage.offers.length : undefined,
        enabled: !!safe,
    });
}
