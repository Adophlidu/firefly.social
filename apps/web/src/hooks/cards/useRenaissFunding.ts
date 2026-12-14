import { useQuery } from '@tanstack/react-query';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getRenaissWalletFunding } from '#/providers/firefly/cards/getRenaissWalletFunding.js';

/** Funding info (cash balance, deposit address) of a Renaiss hosted EOA; disabled without one. */
export function useRenaissFunding(safe: string | null | undefined) {
    return useQuery({
        queryKey: CARDS_QUERY_KEYS.funding(safe ?? undefined),
        queryFn: () => getRenaissWalletFunding(safe as string),
        enabled: !!safe,
        staleTime: STALE_TIMES.MINUTE_1,
    });
}
