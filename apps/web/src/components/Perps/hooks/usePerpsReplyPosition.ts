'use client';

import { getPerpsDexes } from '@dimensiondev/perps/getPerpsDexes';
import {
    perpsAccountQueryOptions,
    type PerpsAddress,
    usePerpsClient,
    usePerpsMarkets,
} from '@dimensiondev/perps-react';
import { useQueries } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
    mapPerpsPositionToCommentPosition,
    pickPerpsPosition,
} from '#/helpers/perps/perpsPositionToCommentPosition.js';
import type { Ltp1PerpsPosition } from '#/helpers/takes/fireflyPosition.js';
import { usePrivyAddresses } from '#/hooks/usePrivyAddresses.js';

/**
 * Resolve the current user's open position in the page's perps market —
 * attached to a published perps comment so its position pill renders.
 *
 * Reads the same dex account queries the account panels use (shared cache, so
 * the page's perps subscriptions keep it fresh), picks the coin's position
 * (largest `positionValue` when several dexes hold one) and maps it onto the
 * `firefly.position` snapshot. Pre-fetched, not on-click, so composing stays
 * instant. Returns null (no pill) without a wallet or an open position.
 *
 * @param coin raw Hyperliquid coin name ("BTC"), i.e. the market route param.
 */
export function usePerpsReplyPosition(coin: string): Ltp1PerpsPosition | null {
    const client = usePerpsClient();
    const markets = usePerpsMarkets();
    const { evm } = usePrivyAddresses();
    const dexes = useMemo(() => getPerpsDexes(markets.data), [markets.data]);

    const accountQueries = useQueries({
        queries:
            evm && dexes.length ? dexes.map((dex) => perpsAccountQueryOptions(client, evm as PerpsAddress, dex)) : [],
    });

    return useMemo(() => {
        if (!evm) return null;
        const assetPositions = accountQueries.flatMap((query) => query.data?.assetPositions ?? []);
        const largest = pickPerpsPosition(assetPositions, coin);
        return largest ? mapPerpsPositionToCommentPosition(largest) : null;
    }, [accountQueries, coin, evm]);
}
