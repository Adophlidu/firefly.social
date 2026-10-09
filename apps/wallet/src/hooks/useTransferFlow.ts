import { STATUS, SwapFromPage } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { type PerpsAddress, usePerpsComputedAccountValue } from '@dimensiondev/perps-react';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { isSameAddress, isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useAtomValue } from 'jotai';
import { compact } from 'lodash-es';
import { useCallback, useMemo, useState } from 'react';

import type { FeeValue } from '#/components/FeeRow.js';
import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { resolveTransferPair } from '#/components/FireflyWallet/accountActions.js';
import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS, arbUsdcTokenFallback } from '#/constants/hyperliquid.js';
import { extractPerpsWithdrawFeeUsd } from '#/helpers/perpsWithdrawFee.js';
import { carryTransferTokenSearch } from '#/helpers/transfer/carriedTokenSearch.js';
import { resolveTransferDefaultToken } from '#/helpers/transfer/defaultToken.js';
import { resolveTransferMinUsd } from '#/helpers/transfer/minAmounts.js';
import { isTransferAccount, type TransferPair } from '#/helpers/transfer/routeMatrix.js';
import { resolveTransferValidation, type TransferValidation } from '#/helpers/transfer/validation.js';
import { useSwapTokenDetail } from '#/hooks/swap/useSwapTokenDetail.js';
import type { PolymarketWithdrawTarget } from '#/hooks/transfer/usePolymarketWithdrawToWallet.js';
import { useTransferExecution } from '#/hooks/transfer/useTransferExecution.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { useIsPerpsBlocked } from '#/hooks/useGeoblock.js';
import { useTokenBalance } from '#/hooks/useTokenBalance.js';
import { useTotalPortfolioValue } from '#/hooks/useTotalPortfolioValue.js';
import type { SwapToken } from '#/providers/swap/types.js';
import type { WithdrawSupportedToken } from '#/providers/types/Firefly.js';
import { getPerpsWithdrawQuoteQueryOptions } from '#/queries/firefly/getPerpsWithdrawQuoteQueryOptions.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getPolymarketWithdrawableAmountQueryOptions } from '#/queries/firefly/getPolymarketWithdrawableAmountQueryOptions.js';
import { getPolymarketWithdrawSupportedTokensQueryOptions } from '#/queries/firefly/getPolymarketWithdrawSupportedTokensQueryOptions.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';
import { getSwapEndpoint } from '#/store/swapEndpoint.js';
import { transferTokenAtom } from '#/store/transfer/transferSettings.js';

/** Token view shared by all three from-accounts. */
export interface TransferFromToken {
    key: string;
    symbol: string;
    name?: string;
    logoUrl?: string;
    chainId: number;
    /** Tokens-account legs execute with this. */
    swapToken?: SwapToken;
    /** Predictions-account legs withdraw this whitelisted token. */
    polymarketTarget?: PolymarketWithdrawTarget;
}

export interface TransferSearch {
    from?: PortfolioAccount;
    to?: PortfolioAccount;
    /** Set on return from /swap/select-token. */
    address?: string;
    chainId?: number;
}

function toWithdrawTarget(supported: WithdrawSupportedToken): PolymarketWithdrawTarget {
    return {
        id: supported.token_address,
        chainId: supported.chain_id,
        symbol: supported.token_symbol,
        name: supported.token_name,
        logoUrl: supported.token_icon,
        decimals: supported.token_decimals,
    };
}

/**
 * State and execution of the unified Transfer page (FW-8185): the From/To pair
 * (search-param addressable with the wallets-home default), the from-account's
 * token resolution (remembered → whitelisted/default), USD amount validation and
 * the per-leg fee preview.
 */
export function useTransferFlow(search: TransferSearch) {
    const navigate = useNavigate();
    const perpsEnabled = envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled;
    const { perAccount } = useTotalPortfolioValue();

    const [amount, setAmount] = useState('');

    const pair = useMemo<TransferPair>(() => {
        // To starts unchosen (Figma 2290:3870); only callers that know their
        // destination navigate with the full pair. Changing From resets To the
        // same way.
        const from = isTransferAccount(search.from) ? search.from : resolveTransferPair(perAccount, perpsEnabled).from;
        if (isTransferAccount(search.to) && search.to !== from) return { from, to: search.to };
        return { from, to: null };
    }, [perAccount, perpsEnabled, search.from, search.to]);
    const { from, to } = pair;

    const setFrom = useCallback(
        (account: PortfolioAccount) => {
            if (account === from) return;
            setAmount('');
            navigate({ to: '/transfer', search: { from: account }, replace: true });
        },
        [from, navigate],
    );
    const swapDirection = useCallback(() => {
        if (to === null) return;
        navigate({ to: '/transfer', search: { from: to, to: from }, replace: true });
    }, [from, to, navigate]);

    const minUsd = resolveTransferMinUsd(pair);

    // ---------------------------------------------------------------- from token
    const rememberedToken = useAtomValue(transferTokenAtom(from, to));

    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();

    // Tokens account: default = remembered → highest-USD stablecoin → highest-USD,
    // restricted to Arbitrum for the Perps leg (pure helper, unit-tested).
    const { data: defaultPick, isLoading: isDefaultTokenLoading } = useQuery({
        queryKey: ['transfer-token-default', evmAddress, solanaAddress, from, to],
        enabled: from === 'tokens' && !search.address && Boolean(evmAddress),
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
                remembered: search.address ? null : rememberedToken,
                candidates: tokens.map((token) => ({
                    id: token.address ?? '',
                    chainId: token.chainId,
                    symbol: token.symbol,
                    usdValue: Number(token.balance ?? 0) * (token.price ?? 0),
                })),
                preferredChainId: to === 'perps' ? ARBITRUM_CHAIN_ID : undefined,
            }),
    });

    const selectedAddress =
        search.address ?? defaultPick?.id ?? (from === 'perps' ? arbUsdcTokenFallback.address : undefined);
    const selectedChainId =
        search.chainId ?? defaultPick?.chainId ?? (from === 'perps' ? ARBITRUM_CHAIN_ID : undefined);

    // Switching only the destination must not re-pick the From token (FW-8230):
    // the carried address/chainId pin the resolution the new pair's default
    // query (remembered atom + preferred chain) would otherwise restart.
    const setTo = useCallback(
        (account: PortfolioAccount) =>
            navigate({
                to: '/transfer',
                search: { from, to: account, ...carryTransferTokenSearch(from, selectedAddress, selectedChainId) },
                replace: true,
            }),
        [from, navigate, selectedAddress, selectedChainId],
    );

    // Predictions account: the Polymarket withdraw whitelist is the candidate set.
    const { data: withdrawWhitelist, isLoading: isWhitelistLoading } = useQuery({
        ...getPolymarketWithdrawSupportedTokensQueryOptions(),
        enabled: from === 'predictions',
    });

    const { data: account } = useQuery({
        ...getPolymarketAccountQueryOptions(),
        enabled: from === 'predictions' || to === 'predictions',
    });
    const proxyAddress = account?.proxyAddress;

    const { data: tokenDetail, isLoading: isDetailLoading } = useSwapTokenDetail({
        address: from === 'tokens' ? selectedAddress : undefined,
        chainId: from === 'tokens' ? selectedChainId : undefined,
    });
    // The balance endpoint serves EVM and Solana rows alike; route by the token's chain.
    const isSolanaFromToken = from === 'tokens' && selectedChainId !== undefined && isSolanaChain(selectedChainId);
    const { data: balanceData, isLoading: isBalanceLoading } = useTokenBalance({
        walletAddress: from === 'tokens' ? (isSolanaFromToken ? solanaAddress : evmAddress) : undefined,
        address: from === 'tokens' ? selectedAddress : undefined,
        chainId: from === 'tokens' ? selectedChainId : undefined,
        refetchInterval: 1000 * 40,
    });

    const whitelistArbUsdc = useMemo(
        () =>
            withdrawWhitelist?.find(
                (token) =>
                    token.chain_id === ARBITRUM_CHAIN_ID &&
                    isSameEthereumAddress(token.token_address, ARBITRUM_USDC_ADDRESS),
            ),
        [withdrawWhitelist],
    );

    const fromToken = useMemo<TransferFromToken | null>(() => {
        switch (from) {
            case 'tokens': {
                if (!tokenDetail) return null;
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
            }
            case 'predictions': {
                // The Perps bridge leg locks the withdraw to Arbitrum USDC.
                if (to === 'perps') {
                    if (!whitelistArbUsdc) return null;
                    const polymarketTarget = toWithdrawTarget(whitelistArbUsdc);
                    return {
                        key: `${whitelistArbUsdc.chain_id}-${whitelistArbUsdc.token_address}`,
                        ...polymarketTarget,
                        polymarketTarget,
                    };
                }
                const picks: Array<{ address: string; chainId: number }> = compact([
                    search.address && search.chainId ? { address: search.address, chainId: search.chainId } : null,
                    rememberedToken
                        ? { address: rememberedToken.tokenId, chainId: rememberedToken.chainId }
                        : (null as { address: string; chainId: number } | null),
                ]);
                const match = picks
                    .map((pick) =>
                        withdrawWhitelist?.find(
                            (token) =>
                                token.chain_id === pick.chainId && isSameAddress(token.token_address, pick.address),
                        ),
                    )
                    .find(Boolean);
                const fallback = withdrawWhitelist?.find((token) => token.chain_id === 137);
                const target = match ?? fallback ?? withdrawWhitelist?.[0];
                if (!target) return null;
                const polymarketTarget = toWithdrawTarget(target);
                return { key: `${target.chain_id}-${target.token_address}`, ...polymarketTarget, polymarketTarget };
            }
            case 'perps':
                return {
                    key: `perps-usdc`,
                    symbol: arbUsdcTokenFallback.symbol,
                    name: arbUsdcTokenFallback.name,
                    logoUrl: arbUsdcTokenFallback.logoURI,
                    chainId: ARBITRUM_CHAIN_ID,
                };
        }
    }, [
        balanceData,
        from,
        rememberedToken,
        search.address,
        search.chainId,
        to,
        tokenDetail,
        whitelistArbUsdc,
        withdrawWhitelist,
    ]);

    const isFromTokenLoading =
        from === 'tokens'
            ? isDefaultTokenLoading || isDetailLoading || isBalanceLoading
            : from === 'predictions'
              ? isWhitelistLoading
              : false;

    const pickFromToken = useCallback(() => {
        // Only the tokens account has a token pill (Figma 2365:4029/4105); the
        // whitelisted accounts transfer their resolved default token.
        if (from !== 'tokens') return;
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
    }, [from, to, navigate]);

    // ---------------------------------------------------------------- balances
    const { data: withdrawableAmount, isLoading: isWithdrawableLoading } = useQuery({
        ...getPolymarketWithdrawableAmountQueryOptions(proxyAddress),
        enabled: from === 'predictions',
    });
    const { withdrawable: perpsWithdrawable, isQueryPending: isPerpsBalanceLoading } = usePerpsComputedAccountValue(
        from === 'perps' ? (evmAddress as PerpsAddress | undefined) : undefined,
    );
    const isAvailableLoading =
        from === 'tokens' ? isBalanceLoading : from === 'predictions' ? isWithdrawableLoading : isPerpsBalanceLoading;

    const { isBlocked: isPerpsBlocked } = useIsPerpsBlocked();

    const tokenBalanceUsd = useMemo(() => {
        const token = fromToken?.swapToken;
        if (!token) return null;
        return Number(token.balance ?? 0) * (token.price ?? 0);
    }, [fromToken]);

    const availableUsd =
        from === 'tokens'
            ? tokenBalanceUsd
            : from === 'predictions'
              ? Number(withdrawableAmount ?? 0)
              : Number(perpsWithdrawable ?? 0);

    const routeUnavailable =
        (from === 'predictions' && to === 'perps' && !whitelistArbUsdc) ||
        ((from === 'perps' || to === 'perps') && isPerpsBlocked);

    // Token-amount input mode (FW-8185): the tokens account types token units
    // next to the token symbol; the other accounts stay USD. Validation, fees
    // and telemetry keep reasoning in USD via `amountUsd`; a missing price
    // sizes to 0 so the minimum check blocks the submit instead of firing a
    // blind transfer. Execution receives the raw input (token units).
    const isTokenAmountMode = from === 'tokens' && Boolean(fromToken?.swapToken);
    const amountUsd = Number.isFinite(Number(amount))
        ? Number(amount) * (isTokenAmountMode ? (fromToken?.swapToken?.price ?? 0) : 1)
        : 0;

    const validation: TransferValidation = resolveTransferValidation({
        hasDestination: to !== null,
        amount: String(amountUsd),
        minUsd,
        availableUsd,
        routeUnavailable,
    });

    // ---------------------------------------------------------------- fee preview
    const debouncedAmount = useDebouncedValue(amount, 300);
    const perpsQuoteInput =
        from === 'perps' && Number(debouncedAmount) > 0
            ? {
                  amount: debouncedAmount,
                  destinationChainId: ARBITRUM_CHAIN_ID,
                  destinationCurrency: ARBITRUM_USDC_ADDRESS,
              }
            : null;
    const { data: perpsQuote, isLoading: isPerpsQuoteLoading } = useQuery(
        getPerpsWithdrawQuoteQueryOptions(perpsQuoteInput),
    );

    const { data: withdrawPreview } = useQuery({
        queryKey: [
            'transfer-withdraw-preview',
            fromToken?.polymarketTarget?.chainId,
            fromToken?.polymarketTarget?.id,
            debouncedAmount,
        ],
        enabled: from === 'predictions' && Number(debouncedAmount) > 0 && Boolean(fromToken?.polymarketTarget),
        staleTime: 30_000,
        queryFn: async () => {
            const target = fromToken?.polymarketTarget;
            if (!target) return null;
            const raw = (Number(debouncedAmount) * 1_000_000).toFixed(0);
            return getFireflyEndpoint().getPolymarketWithdrawAmount(raw, target.id, target.chainId);
        },
    });

    const fee: FeeValue = useMemo(() => {
        if (from === 'perps') {
            if (isPerpsQuoteLoading || !perpsQuote) return 'loading';
            const usd = extractPerpsWithdrawFeeUsd(perpsQuote);
            if (usd === null) return 'loading';
            return usd === 0 ? 'free' : { usd };
        }
        if (from === 'predictions') {
            if (Number(debouncedAmount) <= 0) return 'loading';
            const previewFee = withdrawPreview && 'fee' in withdrawPreview ? Number(withdrawPreview.fee) : null;
            if (previewFee === null || !Number.isFinite(previewFee)) return 'loading';
            return previewFee === 0 ? 'free' : { usd: previewFee };
        }
        // Tokens legs: the fee endpoint is a backend gap (FW-8185 PR table) — show "-".
        return 'loading';
    }, [debouncedAmount, from, isPerpsQuoteLoading, perpsQuote, withdrawPreview]);

    // ---------------------------------------------------------------- execution
    const { execute, isPending } = useTransferExecution({
        pair,
        amount,
        fromToken: fromToken?.swapToken ?? null,
        polymarketTarget: fromToken?.polymarketTarget ?? null,
        proxyAddress,
    });

    return {
        pair,
        from,
        to,
        setFrom,
        setTo,
        swapDirection,
        amount,
        setAmount,
        /** USD value of the typed amount; the validation/telemetry basis. */
        amountUsd,
        isTokenAmountMode,
        minUsd,
        fromToken,
        isFromTokenLoading,
        pickFromToken,
        availableUsd,
        validation,
        fee,
        execute,
        perpsEnabled,
        // Block submits while the From balance is still resolving, so a stale
        // zero/absent availability can't pass validation.
        isPending: isPending || isFromTokenLoading || isAvailableLoading,
    };
}
