import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { solana } from '@dimensiondev/web3/chains/sol';
import { isGreaterThan, multipliedBy } from '@dimensiondev/web3/numbers';
import { isNativeTokenOrSameAddress } from '@dimensiondev/web3/utils/isZeroAddress';
import { useQuery } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import { BigNumber } from 'bignumber.js';
import { compact, first, orderBy } from 'lodash-es';

import { POLYMARKET_DEPOSIT_EVM_CHAIN_IDS } from '#/constants/ethereum.js';
import {
    ARBITRUM_CHAIN_ID,
    ARBITRUM_USDC_ADDRESS,
    arbUsdcTokenFallback,
    hyperliquidUsdcTokenFallback,
    MIN_HYPERLIQUID_DEPOSIT_USDC,
} from '#/constants/hyperliquid.js';
import { useSwapTokenDetail } from '#/hooks/swap/useSwapTokenDetail.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { useTokenBalance } from '#/hooks/useTokenBalance.js';
import { getSwapEndpoint } from '#/store/swapEndpoint.js';

interface SelectedToken {
    address?: string;
    chainId?: string;
}

const PERPS_DEPOSIT_TOKEN_PRICE_REFRESH_INTERVAL = 40 * 1000;

export function resolvePerpsDepositTokenPrice(tokenDetailPrice?: number, balancePrice?: number): number {
    return tokenDetailPrice ?? balancePrice ?? 0;
}

/**
 * The USDC that reaches Hyperliquid, which is what its deposit minimum applies to. The typed USD
 * value is not: at a USDC price above $1 it buys less than the same number of USDC.
 */
export function resolvePerpsDepositReceivedUsdc({
    isSameToken,
    amount,
    quotedAmount,
}: {
    isSameToken: boolean;
    amount: string;
    quotedAmount?: string;
}): string {
    return isSameToken ? amount : (quotedAmount ?? '0');
}

export function usePerpsDepositToken() {
    const { address, chainId } = useSearch({ from: '/perps/deposit' }) as SelectedToken;
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();

    const { data: defaultToken, isLoading: isDefaultTokenLoading } = useQuery({
        queryKey: ['perps-deposit-default-token', evmAddress, solanaAddress],
        enabled: !!evmAddress && !!solanaAddress && !address,
        staleTime: 1000 * 60 * 5,
        retry: false,
        queryFn: async () => {
            if (!evmAddress || !solanaAddress) return [];

            const endpoint = getSwapEndpoint();
            const tokenMap = await endpoint.getUserTokenBalancesMultiChain(compact([evmAddress, solanaAddress]), [
                ...POLYMARKET_DEPOSIT_EVM_CHAIN_IDS,
                solana.id,
            ]);
            return [
                ...(tokenMap.get(evmAddress.toLowerCase()) || []),
                ...(tokenMap.get(solanaAddress.toLowerCase()) || []),
            ];
        },
        select: (data) => {
            if (!data?.length) return null;

            const arbUsdc = data.find(
                (token) =>
                    token.chainId === ARBITRUM_CHAIN_ID &&
                    isNativeTokenOrSameAddress(token.address, ARBITRUM_USDC_ADDRESS),
            );
            if (arbUsdc && isGreaterThan(arbUsdc.balance ?? '0', MIN_HYPERLIQUID_DEPOSIT_USDC)) {
                return arbUsdc;
            }

            const tokenWithMaxValue = first(
                orderBy(data, (token) => multipliedBy(token.balance ?? '0', token.price ?? 0).toNumber(), 'desc'),
            );
            if (
                tokenWithMaxValue &&
                isGreaterThan(
                    multipliedBy(tokenWithMaxValue.balance ?? '0', tokenWithMaxValue.price ?? 0),
                    MIN_HYPERLIQUID_DEPOSIT_USDC,
                )
            ) {
                return tokenWithMaxValue;
            }

            return null;
        },
    });

    const targetTokenAddress = isDefaultTokenLoading
        ? undefined
        : address || defaultToken?.address || ARBITRUM_USDC_ADDRESS;
    const targetTokenChainId = isDefaultTokenLoading
        ? undefined
        : chainId
          ? Number.parseInt(chainId, 10)
          : defaultToken?.chainId || ARBITRUM_CHAIN_ID;
    const { data, isLoading, error } = useSwapTokenDetail({
        address: targetTokenAddress,
        chainId: targetTokenChainId,
        staleTime: PERPS_DEPOSIT_TOKEN_PRICE_REFRESH_INTERVAL,
        refetchInterval: PERPS_DEPOSIT_TOKEN_PRICE_REFRESH_INTERVAL,
    });

    const token =
        isLoading || isDefaultTokenLoading
            ? null
            : error || !data
              ? {
                    id: ARBITRUM_USDC_ADDRESS,
                    address: ARBITRUM_USDC_ADDRESS,
                    decimals: arbUsdcTokenFallback.decimals,
                    chainId: ARBITRUM_CHAIN_ID,
                    logoUrl: arbUsdcTokenFallback.logoURI,
                    name: arbUsdcTokenFallback.name,
                    symbol: arbUsdcTokenFallback.symbol,
                    price: arbUsdcTokenFallback.price,
                }
              : {
                    id: data.address,
                    address: data.address,
                    decimals: data.decimals,
                    chainId: data.chainId,
                    logoUrl: data.logoURI,
                    name: data.name,
                    symbol: data.symbol,
                    price: data.price,
                };

    const walletAddress = !token ? null : isSolanaChain(token.chainId) ? solanaAddress : evmAddress;

    const { data: balanceData, isLoading: isBalanceLoading } = useTokenBalance({
        walletAddress,
        address: token?.id,
        chainId: token?.chainId,
        refetchInterval: 1000 * 40,
    });

    const balance = balanceData?.balance ?? '0';
    return {
        token: token
            ? {
                  ...token,
                  balance,
                  price: resolvePerpsDepositTokenPrice(token.price, balanceData?.price),
                  amount: new BigNumber(balance).toNumber(),
                  rawAmount: multipliedBy(balance, 10 ** token.decimals).toString(),
              }
            : null,
        isLoading,
        isBalanceLoading,
        isDefaultTokenLoading,
        receiveToken: hyperliquidUsdcTokenFallback,
    };
}
