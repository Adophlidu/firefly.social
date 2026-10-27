import { web3 } from '@coral-xyz/anchor';
import { NetworkType } from '@dimensiondev/enums';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { resolveWagmiChain } from '@dimensiondev/web3/chains/resolveWagmiChain';
import { solana as solanaMainnetChain } from '@dimensiondev/web3/chains/sol';
import { ETH_ZERO_ADDRESS, SOL_ZERO_ADDRESS } from '@dimensiondev/web3/constants';
import { multipliedBy } from '@dimensiondev/web3/numbers';
import { formatLamportsToSol } from '@dimensiondev/web3/utils/formatLamportsToSol';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { type Address, formatEther } from 'viem';

import { queryClient } from '#/configs/queryClient.js';
import { config } from '#/configs/wagmiClient.js';
import { privySolanaProvider } from '#/connectors/PrivySolanaWalletAdapter.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { coinGeckoEndpoint } from '#/providers/coingecko/index.js';
import { getDefaultGas } from '#/providers/ethereum/getDefaultGas.js';
import { SolanaTransfer } from '#/providers/solana/Transfer.js';
import type { Token } from '#/providers/types/Transfer.js';

export interface SendNetworkFee {
    /** Gas in the chain's native units. */
    amount: string;
    usd: string;
    symbol: string;
    rawGas: string;
}

/**
 * The transfer's network fee estimate of `{token, to, amount}` (EVM via
 * `getDefaultGas`, Solana via a dry-run transaction), priced through CoinGecko.
 * Shared by the tokens amount form and the composite form's leg-B fee line.
 */
export function useSendNetworkFeeQuery({ token, to, amount }: { token: Token | null; to: string; amount: string }) {
    const { solanaAddress } = useEmbeddedWalletAddresses();
    const solanaTransfer = useMemo(() => new SolanaTransfer(privySolanaProvider), []);

    const networkType = token?.networkType;
    const tokenQueryKey = token ? { id: token.id, chainId: token.chainId, decimals: token.decimals } : null;
    const toQueryKey = networkType === NetworkType.Ethereum ? (to?.toLowerCase() ?? '') : (to ?? '');

    return useQuery({
        queryKey: ['estimateGas', tokenQueryKey, networkType, toQueryKey, amount],
        async queryFn(): Promise<SendNetworkFee | null> {
            if (!to || !amount || !token || !networkType) return null;

            switch (networkType) {
                case NetworkType.Ethereum: {
                    if (!isValidAddressEthereum(to)) return null;
                    const { gas } = await getDefaultGas(config, {
                        token: token as Token<number, Address>,
                        to,
                        amount,
                    });
                    const chain = resolveWagmiChain(token.chainId);
                    if (!chain) return null;
                    const price = await queryClient.ensureQueryData({
                        queryKey: ['fungible', 'token-price', chain.id, ETH_ZERO_ADDRESS],
                        queryFn: () => coinGeckoEndpoint.getFungibleTokenPrice(chain.id, ETH_ZERO_ADDRESS),
                    });
                    const rawGas = gas.toFixed(0);
                    const formatAmount = formatEther(BigInt(rawGas));
                    const usd = multipliedBy(price ?? 0, formatAmount).toString();

                    return {
                        amount: formatAmount,
                        usd,
                        symbol: chain.nativeCurrency.symbol,
                        rawGas,
                    };
                }
                case NetworkType.Solana: {
                    if (!solanaAddress) return null;
                    const transaction = await solanaTransfer.getTransferTransaction({
                        amount,
                        to: to ?? SOL_ZERO_ADDRESS,
                        token,
                    });
                    const latestBlockhash = await solanaTransfer.connection.getLatestBlockhash();
                    transaction.recentBlockhash = latestBlockhash.blockhash;
                    transaction.feePayer = new web3.PublicKey(solanaAddress);
                    const fee = await transaction.getEstimatedFee(solanaTransfer.connection);
                    if (!fee) return null;
                    const price = await coinGeckoEndpoint.getFungibleTokenPrice(
                        solanaMainnetChain.id,
                        SOL_ZERO_ADDRESS,
                    );
                    const formatAmount = removeTrailingZeros(formatLamportsToSol(fee));
                    const usd = multipliedBy(price ?? 0, formatAmount).toString();

                    return {
                        amount: formatAmount,
                        usd,
                        symbol: 'SOL',
                        rawGas: fee.toString(),
                    };
                }
                default:
                    safeUnreachable(networkType);
                    return null;
            }
        },
        enabled: Boolean(token && to && amount),
        retry: 1,
    });
}
