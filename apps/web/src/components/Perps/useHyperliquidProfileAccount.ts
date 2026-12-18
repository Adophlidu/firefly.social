'use client';

import { getPerpsDexes } from '@dimensiondev/perps/getPerpsDexes';
import {
    buildPerpsSpotData,
    computePerpsAccountValue,
    createPerpsClient,
    normalizePerpsAbstractionMode,
} from '@dimensiondev/perps-core';
import {
    perpsAccountQueryOptions,
    type PerpsAddress,
    perpsMarketsQueryOptions,
    perpsSpotAccountQueryOptions,
    perpsSpotMarketsQueryOptions,
    perpsUserAbstractionQueryOptions,
} from '@dimensiondev/perps-react';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { useQueries, useQuery } from '@tanstack/react-query';
import BigNumber from 'bignumber.js';
import { useEffect, useMemo } from 'react';

import { STALE_TIMES } from '#/constants/query.js';
import { addPerpsDexAccountValues } from '#/helpers/perps/addPerpsDexAccountValues.js';

export interface UseHyperliquidProfileAccountResult {
    accountValue: string | undefined;
    unrealizedPnl: BigNumber;
    isLoading: boolean;
    hasActivity: boolean;
}

/**
 * Standalone Hyperliquid account reader for the profile card.
 *
 * Computes Portfolio and unrealized PnL the same way `apps/wallet`'s
 * `PerpsAccountPage` does, reusing the shared perps-core math — not a re-impl.
 * The profile page has no `PerpsClientProvider`, so this owns a read-only
 * client and polls via react-query (5-min stale time + focus refetch), rather
 * than the wallet's websocket stream. If `@dimensiondev/perps-react` ever
 * exposes a provider-free computed-value hook, swap this for it.
 *
 * Portfolio uses `computePerpsAccountValue` so unified / portfolio /
 * DEX-abstraction accounts report `spotTotalUsd` (spot + perps) instead of the
 * raw perps-only `marginSummary.accountValue`. Outside unified and portfolio
 * margin, every HIP-3 dex's own account value is added on top (see
 * `addPerpsDexAccountValues`). PnL is summed
 * across every HIP-3 dex (e.g. `xyz:SOFTBANK`) with BigNumber-exact addition.
 */
export function useHyperliquidProfileAccount(address: string): UseHyperliquidProfileAccountResult {
    // Self-contained read-only client — the profile page has no PerpsClientProvider.
    const client = useMemo(() => createPerpsClient(), []);
    useEffect(() => {
        return () => {
            void client.close();
        };
    }, [client]);

    const enabled = isValidAddressEthereum(address);
    const perpsAddress = address as PerpsAddress;

    // Mirrors @dimensiondev/perps-react's usePerpsComputedAccountValue: the four
    // queries that feed computePerpsAccountValue (abstraction mode, default-dex
    // account summary, spot balances, spot mark prices).
    const abstraction = useQuery({
        ...perpsUserAbstractionQueryOptions(client, perpsAddress),
        enabled,
        staleTime: STALE_TIMES.MINUTE_5,
    });
    const account = useQuery({
        ...perpsAccountQueryOptions(client, perpsAddress),
        enabled,
        staleTime: STALE_TIMES.MINUTE_5,
    });
    const spotAccount = useQuery({
        ...perpsSpotAccountQueryOptions(client, perpsAddress),
        enabled,
        staleTime: STALE_TIMES.MINUTE_5,
    });
    const spotMarkets = useQuery({
        ...perpsSpotMarketsQueryOptions(client),
        enabled,
        staleTime: STALE_TIMES.MINUTE_5,
    });

    // Perp metas → dex enumeration, so PnL is summed across every HIP-3 dex,
    // not just the default dex. Mirrors apps/wallet's PerpsAccountPage.
    const markets = useQuery({
        ...perpsMarketsQueryOptions(client),
        enabled,
        staleTime: STALE_TIMES.MINUTE_5,
    });
    const dexes = useMemo(() => getPerpsDexes(markets.data), [markets.data]);
    const accountQueries = useQueries({
        queries: dexes.map((dex) => ({
            ...perpsAccountQueryOptions(client, perpsAddress, dex),
            enabled,
            staleTime: STALE_TIMES.MINUTE_5,
        })),
    });

    // Portfolio — the wallet's PerpsAccountPage.tsx formula, plus the HIP-3
    // dexes, which the profile shows for any address, not only unified ones.
    const accountValue = useMemo(() => {
        const mode = normalizePerpsAbstractionMode(abstraction.data);
        const summary = account.data
            ? {
                  accountValue: account.data.marginSummary?.accountValue,
                  withdrawable: account.data.withdrawable,
              }
            : undefined;
        const spotData = buildPerpsSpotData(spotAccount.data, spotMarkets.data);
        const computed = computePerpsAccountValue({ mode, summary, spotData });
        // Fall back to the raw perps account value while spot data is still
        // loading (matches PerpsAccountPage.tsx balance computation).
        const value = computed.accountValue ?? account.data?.marginSummary?.accountValue;
        const dexAccountValues = accountQueries.flatMap((query, index) =>
            dexes[index] ? [query.data?.marginSummary?.accountValue] : [],
        );
        return addPerpsDexAccountValues(value, mode, dexAccountValues);
    }, [abstraction.data, account.data, spotAccount.data, spotMarkets.data, accountQueries, dexes]);

    // Positions across every dex (default '' first, then named dexes).
    const positions = useMemo(
        () => accountQueries.flatMap((query) => query.data?.assetPositions ?? []),
        [accountQueries],
    );

    // Unrealized PnL — sum over every dex with BigNumber-exact addition.
    const unrealizedPnl = useMemo(
        () => positions.reduce((total, item) => total.plus(item.position.unrealizedPnl ?? '0'), new BigNumber(0)),
        [positions],
    );

    const isLoading =
        enabled &&
        (account.isPending ||
            abstraction.isPending ||
            spotAccount.isPending ||
            spotMarkets.isPending ||
            markets.isPending ||
            accountQueries.some((query) => query.isPending));

    const hasActivity = Number(accountValue ?? 0) > 0 || positions.some((p) => Number(p.position.szi ?? 0) !== 0);

    return { accountValue, unrealizedPnl, isLoading, hasActivity };
}
