import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { getSupportedChains } from '#/providers/okx/getSupportedChains.js';
import type { SupportedChainResponse } from '#/providers/okx/types.js';

export function useOkxSupportedChains(): UseQueryResult<SupportedChainResponse['data'] | undefined> {
    return useQuery({
        queryKey: ['okx-swap', 'supported-chains'],
        queryFn: async () => {
            const chains = await getSupportedChains();
            // use ethereum chains only
            return chains?.filter((x) => x.dexTokenApproveAddress);
        },
    });
}
