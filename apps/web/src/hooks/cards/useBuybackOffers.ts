import { getBuybackOfferKey } from '@dimensiondev/renaiss/getBuybackOfferKey';
import { useInfiniteQuery } from '@tanstack/react-query';
import { uniqBy } from 'lodash-es';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { getBuybackOffers } from '#/providers/firefly/cards/getBuybackOffers.js';

const PAGE_SIZE = 20;

/** Cards of a hosted EOA still inside their buyback window, flattened across pages and deduped. */
export function useBuybackOffers(safe: string | null | undefined) {
    const query = useInfiniteQuery({
        queryKey: CARDS_QUERY_KEYS.offers(safe ?? undefined),
        queryFn: ({ pageParam }) => getBuybackOffers(safe as string, { limit: PAGE_SIZE, offset: pageParam }),
        initialPageParam: 0,
        getNextPageParam: (lastPage, _, lastOffset) =>
            lastPage.pagination?.hasMore && lastPage.offers.length ? lastOffset + lastPage.offers.length : undefined,
        select: (data) =>
            uniqBy(
                data.pages.flatMap((page) => page.offers),
                getBuybackOfferKey,
            ),
        enabled: !!safe,
    });

    return { ...query, offers: query.data ?? [] };
}
