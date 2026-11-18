import type { QueryClient } from '@tanstack/react-query';
import type { Address } from 'viem';

import { getPolymarketUserValueQueryOptions } from '#/queries/polymarket/getPolymarketUserValueQueryOptions.js';

/**
 * Refreshes what shows the Predictions balance after funds arrived from outside the Predictions
 * flows (a direct transfer from Perps): the proxy's value, the balance cards and the withdrawable
 * pUSD, which is a multi-chain token query.
 */
export function refetchPolymarketBalances(queryClient: QueryClient, proxyAddress: Address | undefined) {
    return Promise.allSettled([
        ...(proxyAddress
            ? [
                  queryClient.refetchQueries({
                      queryKey: getPolymarketUserValueQueryOptions(proxyAddress).queryKey,
                      exact: true,
                      type: 'all',
                  }),
              ]
            : []),
        queryClient.refetchQueries({ queryKey: ['polymarket-balance'] }),
        queryClient.invalidateQueries({ queryKey: ['multi-chain-token'] }),
    ]);
}
