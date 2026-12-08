import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { isSameSwapChain } from '#/helpers/swap/swapPairPolicy.js';
import { getTransferQuickPickTokenRefs, pickPopularSwapTokens } from '#/providers/swap/popularTokens.js';
import type { SupportedChain } from '#/providers/swap/types.js';
import { getSwapEndpoint } from '#/store/swapEndpoint.js';

interface Options {
    /** The chain filter of the picker; `null` when it shows every network. */
    chainId: number | null;
    supportedChains: readonly SupportedChain[];
    enabled?: boolean;
}

/**
 * The Transfer picker's "U" and "Native" quick-pick lists, resolved through the
 * same detail endpoint as the popular list: a token the endpoint does not
 * return is not rendered.
 */
export function useTransferQuickPickTokens({ chainId, supportedChains, enabled = true }: Options) {
    const uRefs = useMemo(
        () =>
            getTransferQuickPickTokenRefs('u', chainId).filter((ref) =>
                supportedChains.some((chain) => isSameSwapChain(chain.chainId, ref.chainId)),
            ),
        [chainId, supportedChains],
    );
    const nativeRefs = useMemo(
        () =>
            getTransferQuickPickTokenRefs('native', chainId).filter((ref) =>
                supportedChains.some((chain) => isSameSwapChain(chain.chainId, ref.chainId)),
            ),
        [chainId, supportedChains],
    );

    const query = useQuery({
        queryKey: ['swap-transfer-quick-pick-tokens', uRefs, nativeRefs],
        queryFn: async () => {
            const tokens = await getSwapEndpoint().getTokenDetailBatch(
                [...uRefs, ...nativeRefs].map((ref) => ({ chainId: String(ref.chainId), address: ref.address })),
            );
            return {
                uTokens: pickPopularSwapTokens(uRefs, tokens),
                nativeTokens: pickPopularSwapTokens(nativeRefs, tokens),
            };
        },
        enabled: enabled && uRefs.length + nativeRefs.length > 0,
        staleTime: 5 * 60 * 1000,
    });

    return {
        uTokens: query.data?.uTokens ?? [],
        nativeTokens: query.data?.nativeTokens ?? [],
        isLoading: query.isLoading,
    };
}
