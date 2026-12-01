'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { chains, visibleChains } from '@dimensiondev/web3/chains/eth';
import { solana } from '@dimensiondev/web3/chains/sol';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import { compact } from 'lodash-es';

import { useHyperliquidProfileAccount } from '#/components/Perps/useHyperliquidProfileAccount.js';
import { STALE_TIMES } from '#/constants/query.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';
import { getMultiChainTokenList } from '#/providers/firefly/endpoint/getMultiChainTokenList.js';
import { fetchPredictionProfile } from '#/providers/firefly/prediction/fetchPredictionProfile.js';
import { getPolymarketAccount } from '#/providers/firefly/prediction/getPolymarketAccount.js';
import { getPolymarketProfileBalance } from '#/providers/firefly/prediction/getPolymarketProfileBalance.js';
import { getPredictionPortfolio } from '#/providers/firefly/prediction/getPredictionPortfolio.js';

/** The wallet lists holdings on its visible chains but totals them over every chain. */
const LIST_CHAIN_IDS = [...visibleChains.map((chain) => chain.id), solana.id];
const TOTAL_CHAIN_IDS = [...chains.map((chain) => chain.id), solana.id];
const PREDICTION_PLATFORM = PredictionPlatform.Polymarket;

function tokensQueryOptions(addresses: string[], chainIds: number[]) {
    return queryOptions({
        queryKey: ['firefly-profile', 'tokens', ...addresses.map((x) => x.toLowerCase()), ...chainIds],
        enabled: addresses.length > 0,
        staleTime: STALE_TIMES.MINUTE_1,
        queryFn: () => getMultiChainTokenList(addresses, chainIds),
    });
}

/** Holdings of the Firefly EVM + Solana wallets on the chains the wallet lists. */
export function fireflyProfileTokensQueryOptions(addresses: string[]) {
    return tokensQueryOptions(addresses, LIST_CHAIN_IDS);
}

/** USD value of the Firefly EVM + Solana wallets' holdings over every chain, as the wallet totals it. */
export function fireflyProfileTokenTotalQueryOptions(addresses: string[]) {
    return queryOptions({
        ...tokensQueryOptions(addresses, TOTAL_CHAIN_IDS),
        select: (list) =>
            list
                .reduce(
                    (total, token) => total.plus(Number(token.tokenPrice) * Number(token.balance) || 0),
                    BigNumber(0),
                )
                .toString(),
    });
}

/**
 * Proxy (Safe) of the viewer's own Polymarket account, as the wallet reads it. getAccount is
 * session-scoped, so other viewers get null; useFireflyProfilePredictionsProxy covers them.
 */
export function useFireflyProfilePolymarketProxy() {
    const { uid, isOwner } = useFireflyProfile();
    const { data, isLoading } = useQuery({
        queryKey: ['firefly-profile', 'polymarket-account', uid],
        enabled: isOwner,
        staleTime: STALE_TIMES.MINUTE_5,
        retry: false,
        queryFn: async () => (await getPolymarketAccount())?.proxyAddress ?? null,
    });
    return { proxy: isOwner ? (data ?? null) : null, isLoading: isOwner && isLoading };
}

/**
 * Polymarket proxy of the profile's Firefly account for any viewer. The owner reads it from
 * getAccount; other viewers ask the public /v1/bets/portfolio, which maps the Firefly EVM wallet
 * to the same proxy (the deposit wallet when one exists). The EVM wallet itself is never the
 * proxy, so it can't be used in its place.
 */
export function useFireflyProfilePredictionsProxy() {
    const { evmAddress, isOwner } = useFireflyProfile();
    const own = useFireflyProfilePolymarketProxy();
    const evm = !isOwner && evmAddress && isValidAddressEthereum(evmAddress) ? evmAddress : null;
    const lookup = useQuery({
        // Shares the cache with the wallet profile's PredictionProfilesCard.
        queryKey: ['bets', 'profiles', evm?.toLowerCase()],
        staleTime: STALE_TIMES.MINUTE_5,
        queryFn: evm ? () => getPredictionPortfolio([evm], { platform: PREDICTION_PLATFORM }) : skipToken,
        select: (data) => data?.result?.find((item) => item.platform === PREDICTION_PLATFORM)?.proxy || null,
    });
    if (isOwner) return own;
    return { proxy: lookup.data ?? null, isLoading: lookup.isLoading };
}

/** The Polymarket profile behind a proxy address; shared with the Predictions list. */
export function fireflyProfilePredictionQueryOptions(proxy: string | null) {
    return queryOptions({
        queryKey: ['prediction', 'profile-detail', PREDICTION_PLATFORM, proxy],
        enabled: !!proxy,
        staleTime: STALE_TIMES.MINUTE_1,
        queryFn: async () => (await fetchPredictionProfile(proxy!, PREDICTION_PLATFORM, true)) ?? null,
    });
}

export interface FireflyPortfolioValues {
    tokens: string;
    predictions: string;
    perps: string;
    total: string;
    isLoading: boolean;
}

/**
 * Current USD value per account, computed like the wallet home (apps/wallet
 * useTotalPortfolioValue): token holdings over every chain, the Polymarket account balance and
 * the Hyperliquid account value. Only the owner can resolve the Polymarket account, so other
 * viewers fall back to the portfolio summary's predictions value (FW-8398).
 */
export function useFireflyPortfolioValues(summaryPredictions: string | undefined): FireflyPortfolioValues {
    const { evmAddress, solanaAddress, isOwner } = useFireflyProfile();
    const addresses = compact([evmAddress, solanaAddress]);

    const tokens = useQuery(fireflyProfileTokenTotalQueryOptions(addresses));

    const { proxy, isLoading: isProxyLoading } = useFireflyProfilePolymarketProxy();
    const predictions = useQuery({
        queryKey: ['polymarket-balance', proxy],
        enabled: !!proxy,
        staleTime: STALE_TIMES.MINUTE_1,
        queryFn: () => getPolymarketProfileBalance(proxy!, true),
        select: (balance) => String(balance?.balance ?? 0),
    });

    const perpsAddress = evmAddress && isValidAddressEthereum(evmAddress) ? evmAddress : '';
    const perps = useHyperliquidProfileAccount(perpsAddress);

    const values = {
        tokens: tokens.data ?? '0',
        predictions: isOwner ? (proxy ? (predictions.data ?? '0') : '0') : (summaryPredictions ?? '0'),
        perps: perps.accountValue ?? '0',
    };

    return {
        ...values,
        total: BigNumber(values.tokens).plus(values.predictions).plus(values.perps).toString(),
        isLoading: tokens.isLoading || isProxyLoading || predictions.isLoading || perps.isLoading,
    };
}
