'use client';

import { solana } from '@dimensiondev/web3/chains/sol';
import { useQuery } from '@tanstack/react-query';
import { arbitrum, base, bsc, mainnet, optimism, polygon, robinhood } from 'viem/chains';

import type { SupportedChain } from '#/providers/swap/types.js';
import { getSwapEndpoint } from '#/store/swapEndpoint.js';

/**
 * Preferred display order for the swap chain lists, matching the web chain
 * filter (`chainsList`): Ethereum, Solana, Robinhood, BNB, Base, Arbitrum,
 * OP, Polygon. Chains outside this list keep the backend response order at
 * the tail.
 */
const SWAP_CHAIN_DISPLAY_ORDER: readonly number[] = [
    mainnet.id,
    solana.id,
    robinhood.id,
    bsc.id,
    base.id,
    arbitrum.id,
    optimism.id,
    polygon.id,
];

export function orderSwapSupportedChains(chains: SupportedChain[]): SupportedChain[] {
    const rank = (chainId: number) => {
        const index = SWAP_CHAIN_DISPLAY_ORDER.indexOf(chainId);
        return index === -1 ? SWAP_CHAIN_DISPLAY_ORDER.length : index;
    };
    return [...chains].sort((left, right) => rank(left.chainId) - rank(right.chainId));
}

/**
 * Shared hook for fetching swap-supported chains from the backend API.
 * Used by both the Swap select-token page and the Receive modal to ensure
 * they display the same set of supported chains.
 */
export function useSwapSupportedChains(options: { enabled?: boolean } = {}): {
    data: SupportedChain[];
    isLoading: boolean;
} {
    const { data = [], isLoading } = useQuery({
        queryKey: ['swap-supported-chains'],
        queryFn: async () => {
            const endpoint = getSwapEndpoint();
            return orderSwapSupportedChains(await endpoint.getSupportedChains());
        },
        enabled: options.enabled ?? true,
        staleTime: 30 * 60 * 1000, // 30 minutes
    });

    return { data, isLoading };
}
