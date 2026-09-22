import { isSameSolanaChainId } from '@dimensiondev/web3/chains/isSameSolanaChainId';
import { isNativeTokenOrSameAddress } from '@dimensiondev/web3/utils/isZeroAddress';
import { useQuery } from '@tanstack/react-query';

import { getSwapEndpoint } from '#/store/swapEndpoint.js';

interface Options {
    address?: string;
    chainId?: number;
    staleTime?: number;
    refetchInterval?: number;
}

export function useSwapTokenDetail({ address, chainId, staleTime = 30 * 60 * 1000, refetchInterval }: Options) {
    return useQuery({
        queryKey: ['swap-token-detail', address, chainId],
        queryFn: async () => {
            if (!address || !chainId) return null;
            const endpoint = getSwapEndpoint();
            const results = await endpoint.getTokenDetailBatch([{ chainId: String(chainId), address }]);
            return (
                results.find((t) => {
                    return isSameSolanaChainId(t.chainId, chainId) && isNativeTokenOrSameAddress(t.address, address);
                }) ?? null
            );
        },
        enabled: !!address && !!chainId,
        staleTime,
        refetchInterval,
    });
}
