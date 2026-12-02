import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { isSameSwapChain } from '#/helpers/swap/swapPairPolicy.js';
import { getPopularSwapTokenRefs, pickPopularSwapTokens } from '#/providers/swap/popularTokens.js';
import type { SupportedChain } from '#/providers/swap/types.js';
import { getSwapEndpoint } from '#/store/swapEndpoint.js';

interface Options {
    /** The chain filter of the picker; `null` when it shows every network. */
    chainId: number | null;
    supportedChains: readonly SupportedChain[];
    enabled?: boolean;
}

export function usePopularSwapTokens({ chainId, supportedChains, enabled = true }: Options) {
    const refs = useMemo(
        () =>
            getPopularSwapTokenRefs(chainId).filter((ref) =>
                supportedChains.some((chain) => isSameSwapChain(chain.chainId, ref.chainId)),
            ),
        [chainId, supportedChains],
    );

    return useQuery({
        queryKey: ['swap-popular-tokens', refs],
        queryFn: async () => {
            const tokens = await getSwapEndpoint().getTokenDetailBatch(
                refs.map((ref) => ({ chainId: String(ref.chainId), address: ref.address })),
            );
            return pickPopularSwapTokens(refs, tokens);
        },
        enabled: enabled && refs.length > 0,
        staleTime: 5 * 60 * 1000,
    });
}
