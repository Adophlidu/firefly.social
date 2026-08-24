import { skipToken, useQuery } from '@tanstack/react-query';

import { STALE_TIMES } from '#/constants/query.js';
import type { TokenHoldersTarget } from '#/helpers/resolveTokenHoldersTarget.js';
import { getTokenHolders } from '#/providers/firefly/endpoint/getTokenHolders.js';

/**
 * Top holders of a token. `target` is `null` for tokens the endpoint can't
 * serve (CEX coins, unsupported chains, the ETH native placeholder) — the query
 * is disabled and the Holders tab stays hidden.
 */
export function useTokenHolders(target: TokenHoldersTarget | null) {
    const result = useQuery({
        queryKey: ['token-holders', target?.chainId, target?.address?.toLowerCase()],
        queryFn: target ? () => getTokenHolders(target.chainId, target.address) : skipToken,
        staleTime: STALE_TIMES.MINUTE_1,
    });

    return {
        ...result,
        isAvailable: !!result.data && (result.data.holders_count > 0 || result.data.list.length > 0),
    };
}
