import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';

import {
    applyCorrectionsToResponse,
    getPolymarketProfileBalanceQueryKey,
    type PolymarketBalanceCacheData,
    reconcileBalanceCorrections,
} from '#/helpers/polymarketBalanceCorrections.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

export function usePolymarketBalance(proxyAddress?: string, refetchInterval?: number, isV2?: boolean) {
    const queryClient = useQueryClient();
    const queryKey = getPolymarketProfileBalanceQueryKey(proxyAddress ?? '');
    const {
        data,
        isLoading: isLoadingBalance,
        isError: isBalanceError,
    } = useQuery({
        queryKey,
        enabled: !!proxyAddress,
        staleTime: 1000 * 60, // 1 minute
        refetchInterval,
        refetchOnMount: 'always',
        retry: false,
        queryFn: !proxyAddress
            ? skipToken
            : async () => {
                  const resp = await getFireflyEndpoint().getPolymarketBalance(proxyAddress, true);
                  if (!resp) {
                      // Null for unknown accounts — zeroed shape, not undefined (an RQ v5 error).
                      return { wallet: proxyAddress, balance: 0, cash_balance: 0, position_balance: 0 };
                  }
                  // Read corrections after the await — sell-time setQueryData writes have landed by then.
                  const cached = queryClient.getQueryData<PolymarketBalanceCacheData>(queryKey);
                  const corrections = reconcileBalanceCorrections(resp, cached?.corrections, Date.now());
                  return { ...applyCorrectionsToResponse(resp, corrections), corrections };
              },
    });

    return {
        availableBalance: data?.cash_balance?.toString() || '0',
        totalBalance: data?.balance?.toString() || '0',
        isLoading: isLoadingBalance,
        isError: isBalanceError,
    };
}
