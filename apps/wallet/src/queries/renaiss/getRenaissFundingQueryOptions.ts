import { queryOptions } from '@tanstack/react-query';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { getRenaissFunding } from '#/providers/renaiss/renaissApi.js';

/** Cash balance (`balances.safeUsdt`), deposit address and chain of a hosted EOA; disabled without one. */
export function getRenaissFundingQueryOptions(safe: string | null) {
    return queryOptions({
        queryKey: CARDS_QUERY_KEYS.funding(safe ?? undefined),
        queryFn: () => getRenaissFunding(safe!),
        enabled: !!safe,
        staleTime: 60_000,
    });
}
