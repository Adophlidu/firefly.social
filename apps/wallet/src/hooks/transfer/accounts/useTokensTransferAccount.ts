import { SwapFromPage } from '@dimensiondev/enums';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { compact } from 'lodash-es';
import { useCallback, useMemo } from 'react';

import type { FeeValue } from '#/components/FeeRow.js';
import { SUPPORTED_SWAP_EVM_CHAIN_IDS } from '#/constants/ethereum.js';
import { checkFreeGasEligibility } from '#/helpers/freeGas/checkFreeGasEligibility.js';
import { getTransferAccountDescriptor } from '#/helpers/transfer/accounts/registry.js';
import { carryTransferTokenSearch } from '#/helpers/transfer/carriedTokenSearch.js';
import { resolveTransferDefaultToken } from '#/helpers/transfer/defaultToken.js';
import { resolveTransferFreeGasCheck } from '#/helpers/transfer/freeGasCheck.js';
import { resolveHubReceive } from '#/helpers/transfer/resolveHubReceive.js';
import { resolveTransferSwapRoute } from '#/helpers/transfer/swapRoute.js';
import { useNativeTokenGasReserve } from '#/hooks/swap/useNativeTokenGasReserve.js';
import { useSwapSupportedChains } from '#/hooks/swap/useSwapSupportedChains.js';
import { useSwapTokenDetail } from '#/hooks/swap/useSwapTokenDetail.js';
import type { TransferAccountView, TransferFromToken, TransferViewContext } from '#/hooks/transfer/accounts/types.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { useTokenBalance } from '#/hooks/useTokenBalance.js';
import type { SwapToken } from '#/providers/swap/types.js';
import { getSlippagePercent } from '#/store/swap/swapSettings.js';
import { getSwapEndpoint } from '#/store/swapEndpoint.js';

/**
 * The Tokens account as the From side: default = remembered → highest-USD stablecoin → highest-USD
 * (restricted to the destination's preferred chain: Arbitrum for Perps, BSC for Cards), or the token
 * picked in the selector; amounts in token units. A destination that takes EVM tokens only (Cards)
 * leaves Solana out of the default scan and the picker, and cannot run with a Solana token carried in.
 */
export function useTokensTransferView({
    pair: { from, to },
    picked,
    rememberedToken,
    anchor,
    amount,
    debouncedAmount,
    proxyAddress,
    legToken,
}: TransferViewContext): TransferAccountView {
    const navigate = useNavigate();
    const isFrom = from === 'tokens';
    const destination = to ? getTransferAccountDescriptor(to) : null;
    const preferredChainId = destination?.preferredSourceChainId;
    const isEvmOnly = destination?.evmSourceOnly === true;
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();
    const shouldScanDefault = isFrom && !picked.address;
    const { data: supportedChains, isLoading: isSupportedChainsLoading } = useSwapSupportedChains({
        enabled: shouldScanDefault,
    });
    const defaultScanChainIds = useMemo(
        () =>
            supportedChains.length > 0
                ? supportedChains.map((chain) => chain.chainId)
                : [...SUPPORTED_SWAP_EVM_CHAIN_IDS, 101],
        [supportedChains],
    );

    const { data: defaultPick, isLoading: isDefaultTokenLoading } = useQuery({
        queryKey: ['transfer-token-default', evmAddress, solanaAddress, defaultScanChainIds, from, to],
        enabled: shouldScanDefault && Boolean(evmAddress) && !isSupportedChainsLoading,
        staleTime: 1000 * 60,
        retry: false,
        queryFn: async () => {
            const chainIds = defaultScanChainIds.filter((chainId) => !isEvmOnly || !isSolanaChain(chainId));
            if (preferredChainId !== undefined && !chainIds.includes(preferredChainId)) {
                chainIds.push(preferredChainId);
            }
            const owners = isEvmOnly ? [evmAddress] : [evmAddress, solanaAddress];
            const tokenMap = await getSwapEndpoint().getUserTokenBalancesMultiChain(compact(owners), chainIds);
            return compact(owners).flatMap((owner) => tokenMap.get(owner.toLowerCase()) ?? []);
        },
        select: (tokens: SwapToken[]) =>
            resolveTransferDefaultToken({
                remembered: picked.address ? null : rememberedToken,
                candidates: tokens
                    .filter((token) => !token.isStockToken && Number(token.balance ?? 0) > 0)
                    .map((token) => ({
                        id: token.address ?? '',
                        chainId: token.chainId,
                        symbol: token.symbol,
                        usdValue: Number(token.balance ?? 0) * (token.price ?? 0),
                    })),
                preferredChainId,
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

    // FW-8229: would this deposit be gas-free? Only direct (non-swap) routes can be, and the check
    // mirrors the tx type the fund hook submits; the backend check is the single source of truth.
    const freeGasCheck = isFrom
        ? resolveTransferFreeGasCheck(to, selectedChainId, selectedAddress, legToken.token)
        : null;
    const { data: isFreeGas } = useQuery({
        queryKey: ['transfer-free-gas-check', evmAddress, freeGasCheck],
        enabled: Boolean(evmAddress) && freeGasCheck !== null,
        staleTime: 30_000,
        retry: false,
        queryFn: () => checkFreeGasEligibility(freeGasCheck!),
    });

    // Fall back to the balance row when token-detail-batch has no entry for an owned token.
    const resolvedTokenDetail =
        tokenDetail ?? (!isDetailLoading && balanceData?.address && balanceData?.symbol ? balanceData : null);

    // Every other token bridges to the destination's funding token: quote that swap to show its
    // execution fee (FW-8185) and what it delivers. The quote names the router, so the sponsored-gas preview below can
    // run the exact check the submit pre-flights — display and execution agree on both routes.
    const swapRoute = isFrom ? resolveTransferSwapRoute(to, selectedChainId, selectedAddress) : null;
    const quoteWalletAddress = isSolanaToken ? solanaAddress : evmAddress;
    const recipientWalletAddress = swapRoute?.recipient === 'polymarket-proxy' ? proxyAddress : evmAddress;
    const quoteDecimals = resolvedTokenDetail?.decimals;
    const { data: swapQuote, isLoading: isSwapQuoteLoading } = useQuery({
        queryKey: [
            'transfer-swap-quote',
            quoteWalletAddress,
            recipientWalletAddress,
            selectedAddress,
            selectedChainId,
            swapRoute?.toTokenAddress,
            debouncedAmount,
        ],
        enabled:
            swapRoute !== null &&
            quoteDecimals !== undefined &&
            Number(debouncedAmount) > 0 &&
            Boolean(quoteWalletAddress) &&
            Boolean(recipientWalletAddress),
        staleTime: 10_000,
        // The minimum is checked against this quote, so it follows the market like the swap form's.
        refetchInterval: 10_000,
        retry: 1,
        queryFn: () =>
            getSwapEndpoint().getCrossChainQuote({
                fromTokenAddress: selectedAddress!,
                toTokenAddress: swapRoute!.toTokenAddress,
                amount: debouncedAmount,
                fromChainId: selectedChainId!,
                toChainId: swapRoute!.toChainId,
                fromDecimals: quoteDecimals!,
                // The fund hooks submit with 'auto'; the quote endpoint takes the resolved number.
                slippage: getSlippagePercent('auto').toString(),
                userWalletAddress: quoteWalletAddress!,
                recipientWalletAddress: recipientWalletAddress!,
            }),
    });

    const routerAddress = swapQuote?.tx?.to;
    const routerFreeGasCheck =
        swapRoute !== null && routerAddress && selectedChainId !== undefined
            ? { chainId: selectedChainId, txType: swapRoute.freeGasTxType, to: routerAddress }
            : null;
    const { data: isRouterFreeGas } = useQuery({
        queryKey: ['transfer-free-gas-check', evmAddress, routerFreeGasCheck],
        enabled: Boolean(evmAddress) && routerFreeGasCheck !== null,
        staleTime: 30_000,
        retry: false,
        queryFn: () => checkFreeGasEligibility(routerFreeGasCheck!),
    });

    const token = useMemo<TransferFromToken | null>(() => {
        if (!isFrom || !resolvedTokenDetail) return null;
        return {
            key: resolvedTokenDetail.address,
            symbol: resolvedTokenDetail.symbol,
            name: resolvedTokenDetail.name,
            logoUrl: resolvedTokenDetail.logoURI,
            chainId: resolvedTokenDetail.chainId,
            swapToken: {
                ...resolvedTokenDetail,
                balance: balanceData?.balance ?? '0',
                price: balanceData?.price ?? resolvedTokenDetail.price ?? 0,
            },
        };
    }, [balanceData, isFrom, resolvedTokenDetail]);

    // The token pill sits with the Tokens account (Figma 2365:4029/4105): as From it picks among the
    // wallet's own tokens.
    const pickToken = useCallback(() => {
        if (!isFrom) return;
        navigate({
            to: '/swap/select-token',
            search: {
                side: 'pay',
                from: SwapFromPage.Transfer,
                account: 'tokens',
                // Echoed back so the picker roundtrip keeps the pair — including
                // an unchosen To (omitted, not null: search params have no null) — and the anchor.
                transferFrom: from,
                ...(to ? { transferTo: to } : {}),
                ...(anchor ? { anchor } : {}),
                ...(isEvmOnly ? { evmOnly: true } : {}),
            },
            // Replace, like every other picker entry point (useGoToSelectToken):
            // the return replaces the picker's entry, so a pushed entry would
            // strand this /transfer below the returned one and back would need
            // a second press (the first would revert the picked token).
            replace: true,
        });
    }, [anchor, from, isEvmOnly, isFrom, navigate, to]);

    const swapToken = token?.swapToken;
    const availableUsd = swapToken ? Number(swapToken.balance ?? 0) * (swapToken.price ?? 0) : null;
    // A native token pays its own gas, so Max leaves the same reserve the Swap form does. ERC20 gas is
    // paid in the native token, and the swap fees come out of what arrives: nothing to keep back.
    const { gasReserve, isLoading: isGasReserveLoading } = useNativeTokenGasReserve(
        swapToken ?? null,
        swapToken ? swapToken.chainId : null,
    );
    const reserveUsd = gasReserve ? Number(gasReserve) * (swapToken?.price ?? 0) : 0;

    const fee = useMemo<FeeValue>(() => {
        // Direct (non-swap) routes: an unchecked/erroring or ineligible leg shows "-", only a
        // definitive pass claims free (FW-8229). Swap routes: the platform fee always applies and
        // the gas does too unless the router tx is sponsored; a quote without any fee field keeps "-".
        if (swapRoute === null) return isFreeGas === true ? 'free' : 'loading';
        if (Number(debouncedAmount) <= 0 || !swapQuote) return 'loading';
        const gasPart = isRouterFreeGas === true ? 0 : swapQuote.gasUsd;
        const parts = [swapQuote.platformFeeUsd, gasPart].filter(
            (value): value is number => value !== undefined && Number.isFinite(value),
        );
        if (parts.length === 0) return 'loading';
        const usd = parts.reduce((total, value) => total + value, 0);
        return usd === 0 ? 'free' : { usd };
    }, [debouncedAmount, isFreeGas, isRouterFreeGas, swapQuote, swapRoute]);

    const sourceReceive = resolveHubReceive({
        amount,
        debouncedAmount,
        // `resolveTransferFreeGasCheck` is non-null exactly on the direct-deposit routes.
        directSymbol: freeGasCheck !== null ? resolvedTokenDetail?.symbol : undefined,
        isSwapRoute: swapRoute !== null,
        isQuoteLoading: isSwapQuoteLoading,
        quote: swapQuote,
    });

    return {
        token,
        isTokenLoading:
            (shouldScanDefault && isSupportedChainsLoading) ||
            isDefaultTokenLoading ||
            isDetailLoading ||
            isBalanceLoading,
        isAvailableLoading: isBalanceLoading || isGasReserveLoading,
        availableUsd,
        reserveUsd: Number.isFinite(reserveUsd) ? reserveUsd : 0,
        ...(gasReserve ? { reserveTokenAmount: gasReserve } : {}),
        fee,
        sourceReceive,
        // A Solana token carried in from another pair cannot fund an EVM-only destination.
        routeUnavailable: isFrom && isEvmOnly && isSolanaToken,
        pickToken,
        tokenSearch,
    };
}
