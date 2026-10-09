import { SwapFromPage } from '@dimensiondev/enums';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { compact } from 'lodash-es';
import { useCallback, useMemo } from 'react';

import { ARBITRUM_CHAIN_ID } from '#/constants/hyperliquid.js';
import { getTransferAccountDescriptor } from '#/helpers/transfer/accounts/registry.js';
import { carryTransferTokenSearch } from '#/helpers/transfer/carriedTokenSearch.js';
import { resolveTransferDefaultToken } from '#/helpers/transfer/defaultToken.js';
import { useSwapTokenDetail } from '#/hooks/swap/useSwapTokenDetail.js';
import type { TransferAccountView, TransferFromToken, TransferViewContext } from '#/hooks/transfer/accounts/types.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { useTokenBalance } from '#/hooks/useTokenBalance.js';
import type { SwapToken } from '#/providers/swap/types.js';
import { getSwapEndpoint } from '#/store/swapEndpoint.js';

/**
 * The Tokens account as the From side: default = remembered → highest-USD stablecoin → highest-USD
 * (restricted to the destination's preferred chain, Arbitrum for Perps), or the token picked in the
 * selector; amounts in token units.
 */
export function useTokensTransferView({
    pair: { from, to },
    picked,
    rememberedToken,
}: TransferViewContext): TransferAccountView {
    const navigate = useNavigate();
    const isFrom = from === 'tokens';
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();

    const { data: defaultPick, isLoading: isDefaultTokenLoading } = useQuery({
        queryKey: ['transfer-token-default', evmAddress, solanaAddress, from, to],
        enabled: isFrom && !picked.address && Boolean(evmAddress),
        staleTime: 1000 * 60,
        retry: false,
        queryFn: async () => {
            const tokenMap = await getSwapEndpoint().getUserTokenBalancesMultiChain(
                compact([evmAddress, solanaAddress]),
                [1, 137, 8453, ARBITRUM_CHAIN_ID, 10, 101],
            );
            return [
                ...(tokenMap.get((evmAddress ?? '').toLowerCase()) ?? []),
                ...(tokenMap.get((solanaAddress ?? '').toLowerCase()) ?? []),
            ];
        },
        select: (tokens: SwapToken[]) =>
            resolveTransferDefaultToken({
                remembered: picked.address ? null : rememberedToken,
                candidates: tokens.map((token) => ({
                    id: token.address ?? '',
                    chainId: token.chainId,
                    symbol: token.symbol,
                    usdValue: Number(token.balance ?? 0) * (token.price ?? 0),
                })),
                preferredChainId: to ? getTransferAccountDescriptor(to).preferredSourceChainId : undefined,
            }),
    });

    const selectedAddress = picked.address ?? defaultPick?.id;
    const selectedChainId = picked.chainId ?? defaultPick?.chainId;
    const tokenSearch = useMemo(
        () => carryTransferTokenSearch(from, selectedAddress, selectedChainId),
        [from, selectedAddress, selectedChainId],
    );

    const { data: tokenDetail, isLoading: isDetailLoading } = useSwapTokenDetail({
        address: isFrom ? selectedAddress : undefined,
        chainId: isFrom ? selectedChainId : undefined,
    });
    // The balance endpoint serves EVM and Solana rows alike; route by the token's chain.
    const isSolanaToken = isFrom && selectedChainId !== undefined && isSolanaChain(selectedChainId);
    const { data: balanceData, isLoading: isBalanceLoading } = useTokenBalance({
        walletAddress: isFrom ? (isSolanaToken ? solanaAddress : evmAddress) : undefined,
        address: isFrom ? selectedAddress : undefined,
        chainId: isFrom ? selectedChainId : undefined,
        refetchInterval: 1000 * 40,
    });

    const token = useMemo<TransferFromToken | null>(() => {
        if (!isFrom || !tokenDetail) return null;
        return {
            key: tokenDetail.address,
            symbol: tokenDetail.symbol,
            name: tokenDetail.name,
            logoUrl: tokenDetail.logoURI,
            chainId: tokenDetail.chainId,
            swapToken: {
                ...tokenDetail,
                balance: balanceData?.balance ?? '0',
                price: balanceData?.price ?? tokenDetail.price ?? 0,
            },
        };
    }, [balanceData, isFrom, tokenDetail]);

    // Only the tokens account has a token pill (Figma 2365:4029/4105); the whitelisted accounts
    // transfer their resolved default token.
    const pickToken = useCallback(() => {
        if (!isFrom) return;
        navigate({
            to: '/swap/select-token',
            search: {
                side: 'pay',
                from: SwapFromPage.Transfer,
                account: 'tokens',
                // Echoed back so the picker roundtrip keeps the pair — including
                // an unchosen To (omitted, not null: search params have no null).
                transferFrom: from,
                ...(to ? { transferTo: to } : {}),
            },
        });
    }, [from, isFrom, navigate, to]);

    const swapToken = token?.swapToken;
    const availableUsd = swapToken ? Number(swapToken.balance ?? 0) * (swapToken.price ?? 0) : null;

    return {
        token,
        isTokenLoading: isDefaultTokenLoading || isDetailLoading || isBalanceLoading,
        isAvailableLoading: isBalanceLoading,
        availableUsd,
        // The fee endpoint of the Tokens legs is a backend gap (FW-8185 PR table): shown as "-".
        fee: 'loading',
        routeUnavailable: false,
        pickToken,
        tokenSearch,
    };
}
