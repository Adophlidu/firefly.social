'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { visibleChains } from '@dimensiondev/web3/chains/eth';
import { solana } from '@dimensiondev/web3/chains/sol';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import { compact } from 'lodash-es';

import { useHyperliquidProfileAccount } from '#/components/Perps/useHyperliquidProfileAccount.js';
import { STALE_TIMES } from '#/constants/query.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';
import { getMultiChainTokenList } from '#/providers/firefly/endpoint/getMultiChainTokenList.js';
import { fetchPredictionProfile } from '#/providers/firefly/prediction/fetchPredictionProfile.js';
import { getPolymarketProfileBalance } from '#/providers/firefly/prediction/getPolymarketProfileBalance.js';

const CHAIN_IDS = [...visibleChains.map((chain) => chain.id), solana.id];
const PREDICTION_PLATFORM = PredictionPlatform.Polymarket;

/** Holdings of the Firefly EVM + Solana wallets; shared by the Assets list and the Portfolio cards. */
export function fireflyProfileTokensQueryOptions(addresses: string[]) {
    return queryOptions({
        queryKey: ['firefly-profile', 'tokens', ...addresses.map((x) => x.toLowerCase())],
        enabled: addresses.length > 0,
        staleTime: STALE_TIMES.MINUTE_1,
        queryFn: () => getMultiChainTokenList(addresses, CHAIN_IDS),
    });
}

/** The Polymarket account behind the Firefly EVM wallet; shared with the Predictions list. */
export function fireflyProfilePredictionQueryOptions(evmAddress: string | null) {
    return queryOptions({
        queryKey: ['prediction', 'profile-detail', PREDICTION_PLATFORM, evmAddress],
        enabled: !!evmAddress,
        staleTime: STALE_TIMES.MINUTE_1,
        queryFn: async () => (await fetchPredictionProfile(evmAddress!, PREDICTION_PLATFORM, true)) ?? null,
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
 * Current USD value per account, computed from the same sources as the wallet home
 * (apps/wallet useTotalPortfolioValue): token holdings, the Polymarket balance and the
 * Hyperliquid account value. The portfolio summary endpoint lags and leaves out spot
 * balances on Hyperliquid, so its values disagree with the wallet (FW-8398).
 */
export function useFireflyPortfolioValues(): FireflyPortfolioValues {
    const { evmAddress, solanaAddress } = useFireflyProfile();
    const addresses = compact([evmAddress, solanaAddress]);

    const tokens = useQuery({
        ...fireflyProfileTokensQueryOptions(addresses),
        select: (list) =>
            list
                .reduce(
                    (total, token) => total.plus(Number(token.tokenPrice) * Number(token.balance) || 0),
                    BigNumber(0),
                )
                .toString(),
    });

    const predictionProfile = useQuery(fireflyProfilePredictionQueryOptions(evmAddress));
    const proxy = predictionProfile.data?.proxy;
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
        predictions: proxy ? (predictions.data ?? '0') : '0',
        perps: perps.accountValue ?? '0',
    };

    return {
        ...values,
        total: BigNumber(values.tokens).plus(values.predictions).plus(values.perps).toString(),
        isLoading: tokens.isLoading || predictionProfile.isLoading || predictions.isLoading || perps.isLoading,
    };
}
