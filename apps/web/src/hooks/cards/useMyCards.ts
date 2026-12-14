import { useInfiniteQuery } from '@tanstack/react-query';
import { uniqBy } from 'lodash-es';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { getRenaissUserCards } from '#/providers/firefly/cards/getRenaissUserCards.js';

const PAGE_SIZE = 20;

/**
 * Cards a hosted EOA holds, flattened across pages and deduped by `tokenId`. `total` is the backend's
 * `pagination.total` from the first page, when it sends one.
 */
export function useMyCards(safe: string | null | undefined) {
    const query = useInfiniteQuery({
        queryKey: CARDS_QUERY_KEYS.myCards(safe ?? undefined),
        queryFn: ({ pageParam }) => getRenaissUserCards(safe as string, { limit: PAGE_SIZE, offset: pageParam }),
        initialPageParam: 0,
        getNextPageParam: (lastPage, _, lastOffset) =>
            lastPage.pagination?.hasMore && lastPage.cards.length ? lastOffset + lastPage.cards.length : undefined,
        select: (data) => {
            const total = data.pages[0]?.pagination?.total;
            return {
                cards: uniqBy(
                    data.pages.flatMap((page) => page.cards),
                    (card) => card.tokenId,
                ),
                total: typeof total === 'number' ? total : undefined,
            };
        },
        enabled: !!safe,
    });

    return { ...query, cards: query.data?.cards ?? [], total: query.data?.total };
}
