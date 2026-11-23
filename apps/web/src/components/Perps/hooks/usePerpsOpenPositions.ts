'use client';

import { getPerpsDexes } from '@dimensiondev/perps/getPerpsDexes';
import { createPerpsClient } from '@dimensiondev/perps-core';
import { perpsAccountQueryOptions, type PerpsAddress, perpsMarketsQueryOptions } from '@dimensiondev/perps-react';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import type { ClearinghouseStateResponse } from '@nktkas/hyperliquid/api/info';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

import { STALE_TIMES } from '#/constants/query.js';

export type PerpsOpenPosition = ClearinghouseStateResponse['assetPositions'][number]['position'];

/** A read-only Hyperliquid client owned by the caller; profile pages have no PerpsClientProvider. */
export function useReadonlyPerpsClient() {
    const client = useMemo(() => createPerpsClient(), []);
    useEffect(() => () => void client.close(), [client]);
    return client;
}

/** The open positions of any address across every Hyperliquid dex, read from the public API. */
export function usePerpsOpenPositions(address: string | null | undefined) {
    const client = useReadonlyPerpsClient();
    const enabled = !!address && isValidAddressEthereum(address);
    const perpsAddress = address as PerpsAddress;

    const markets = useQuery({ ...perpsMarketsQueryOptions(client), enabled, staleTime: STALE_TIMES.MINUTE_5 });
    const dexes = useMemo(() => getPerpsDexes(markets.data), [markets.data]);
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
        isLoading: enabled && (markets.isLoading || accounts.some((query) => query.isLoading)),
    };
}
