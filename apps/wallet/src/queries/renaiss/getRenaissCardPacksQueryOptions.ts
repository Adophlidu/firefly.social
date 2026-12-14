import { queryOptions } from '@tanstack/react-query';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { getRenaissCardPacks } from '#/providers/renaiss/renaissApi.js';

/** Every pack of the network; the catalog changes rarely, so it is kept for five minutes. */
export function getRenaissCardPacksQueryOptions() {
    return queryOptions({
        queryKey: CARDS_QUERY_KEYS.packs(),
        queryFn: getRenaissCardPacks,
        staleTime: 5 * 60_000,
    });
}
