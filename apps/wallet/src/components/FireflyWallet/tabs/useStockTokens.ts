import { useQuery } from '@tanstack/react-query';
import { orderBy } from 'lodash-es';

import { getStockTokenUsdValue } from '#/components/SwapUI/TokenSelector/stockTokenPresentation.js';
import { SUPPORTED_SWAP_EVM_CHAIN_IDS } from '#/constants/ethereum.js';
import { useCachedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import type { SwapToken } from '#/providers/swap/types.js';
import { getSwapEndpoint } from '#/store/swapEndpoint.js';

const SOLANA_CHAIN_ID = 101;

/**
 * Stock tokens held by the wallets: the swap API's muti-chain balances filtered
 * to `isStockToken` with a non-zero balance (FW-8181 Stocks tab).
 */
export function useStockTokens() {
    const { evmAddress, solanaAddress, isPrivyReady } = useCachedWalletAddresses();

    return useQuery({
        queryKey: ['wallet-stock-tokens', evmAddress, solanaAddress],
        enabled: isPrivyReady && Boolean(evmAddress || solanaAddress),
        staleTime: 30 * 1000,
        queryFn: async () => {
            const endpoint = getSwapEndpoint();
            const [evmTokens, solanaTokens] = await Promise.all([
                evmAddress ? endpoint.getUserTokenBalances(evmAddress, [...SUPPORTED_SWAP_EVM_CHAIN_IDS]) : [],
                solanaAddress ? endpoint.getUserTokenBalances(solanaAddress, [SOLANA_CHAIN_ID]) : [],
            ]);
            return orderBy(
                [...evmTokens, ...solanaTokens]
                    .filter((token) => token.isStockToken && token.balance && Number.parseFloat(token.balance) > 0)
                    // The balance API returns a price but no USD value; without it every row reads $0.
                    .map((token) => ({ ...token, usdValue: token.usdValue ?? getStockTokenUsdValue(token) })),
                [(token: SwapToken) => token.usdValue ?? 0],
                ['desc'],
            );
        },
    });
}
