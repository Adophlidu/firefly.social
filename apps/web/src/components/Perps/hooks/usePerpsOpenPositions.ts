'use client';

import { getPerpsDexes } from '@dimensiondev/perps/getPerpsDexes';
import { createPerpsClient } from '@dimensiondev/perps-core';
import { perpsAccountQueryOptions, type PerpsAddress, perpsMarketsQueryOptions } from '@dimensiondev/perps-react';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import type { ClearinghouseStateResponse, FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

import { STALE_TIMES } from '#/constants/query.js';

export type PerpsOpenPosition = ClearinghouseStateResponse['assetPositions'][number]['position'];
export type PerpsOpenOrder = FrontendOpenOrdersResponse[number];

/** A read-only Hyperliquid client owned by the caller; profile pages have no PerpsClientProvider. */
export function useReadonlyPerpsClient() {
    const client = useMemo(() => createPerpsClient(), []);
    useEffect(() => () => void client.close(), [client]);
    return client;
}

/** Every Hyperliquid dex (the main one and the HIP-3 ones), from the market list. */
function usePerpsDexes(client: ReturnType<typeof createPerpsClient>, enabled: boolean) {
    const markets = useQuery({ ...perpsMarketsQueryOptions(client), enabled, staleTime: STALE_TIMES.MINUTE_5 });
    const dexes = useMemo(() => getPerpsDexes(markets.data), [markets.data]);
    const szDecimalsByCoin = useMemo(
        () =>
            new Map(
                (markets.data ?? []).flatMap((metadata) =>
                    metadata.universe.map((coin) => [coin.name, coin.szDecimals] as const),
                ),
            ),
        [markets.data],
    );
    return { dexes, szDecimalsByCoin, isLoading: markets.isLoading };
}

/** The open positions of any address across every Hyperliquid dex, read from the public API. */
export function usePerpsOpenPositions(address: string | null | undefined) {
    const client = useReadonlyPerpsClient();
    const enabled = !!address && isValidAddressEthereum(address);
    const perpsAddress = address as PerpsAddress;

    const markets = usePerpsDexes(client, enabled);
    const { dexes } = markets;
    const accounts = useQueries({
        queries: dexes.map((dex) => ({
            ...perpsAccountQueryOptions(client, perpsAddress, dex),
            enabled,
            staleTime: STALE_TIMES.MINUTE_1,
        })),
    });
    const positions = accounts
        .flatMap((query) => query.data?.assetPositions ?? [])
        .map(({ position }) => position)
        .filter((position) => Number(position.szi) !== 0);

    return {
        positions,
        /** Size precision per market, which price formatting needs. */
        szDecimalsByCoin: markets.szDecimalsByCoin,
        isLoading: enabled && (markets.isLoading || accounts.some((query) => query.isLoading)),
    };
}

/** The open orders of any address across every Hyperliquid dex, newest first. */
export function usePerpsOpenOrders(address: string): { orders: PerpsOpenOrder[]; isLoading: boolean } {
    const client = useReadonlyPerpsClient();
    const enabled = isValidAddressEthereum(address);
    const markets = usePerpsDexes(client, enabled);
    const queries = useQueries({
        queries: markets.dexes.map((dex) => ({
            queryKey: ['perps', 'open-orders', address.toLowerCase(), dex],
            queryFn: ({ signal }: { signal: AbortSignal }) =>
                client.info.frontendOpenOrders({ user: address as PerpsAddress, dex }, signal),
            enabled,
            staleTime: STALE_TIMES.MINUTE_1,
        })),
    });
    const orders = queries
        .flatMap((query) => query.data ?? [])
        .toSorted((first, second) => second.timestamp - first.timestamp);

    return {
        orders,
        isLoading: enabled && (markets.isLoading || queries.some((query) => query.isLoading)),
    };
}
