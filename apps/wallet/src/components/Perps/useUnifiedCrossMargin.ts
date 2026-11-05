import { getPerpsDexes } from '@dimensiondev/perps/getPerpsDexes';
import {
    perpsAccountQueryOptions,
    type PerpsAddress,
    perpsSpotAccountQueryOptions,
    usePerpsClient,
    usePerpsMarkets,
} from '@dimensiondev/perps-react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { computeUnifiedCrossMargin } from '#/components/Perps/computeUnifiedAccountRisk.js';

const EMPTY_ADDRESS = '0x0000000000000000000000000000000000000000';

/**
 * The collateral and maintenance margin behind a cross position in `coin`. Firefly switches every
 * account to Hyperliquid's unified mode, where a collateral token's spot balance backs the cross
 * positions of every DEX settled in it, so the perp account value of one DEX is not the answer.
 */
export function useUnifiedCrossMargin(address: PerpsAddress | undefined, coin: string) {
    const client = usePerpsClient();
    const markets = usePerpsMarkets();
    const dexes = useMemo(() => getPerpsDexes(markets.data), [markets.data]);
    const queryAddress = address ?? EMPTY_ADDRESS;
    const spotAccount = useQuery({
        ...perpsSpotAccountQueryOptions(client, queryAddress),
        enabled: Boolean(address),
    });
    const accountQueries = useQueries({
        queries: dexes.map((dex) => ({
            ...perpsAccountQueryOptions(client, queryAddress, dex),
            enabled: Boolean(address),
        })),
    });

    return useMemo(() => {
        const collateralToken = markets.data?.find((metadata) =>
            metadata.universe.some(({ name }) => name === coin),
        )?.collateralToken;
        // A missing DEX would overstate the collateral, so wait for all of them.
        if (collateralToken === undefined || !spotAccount.data || accountQueries.some((query) => !query.data)) {
            return;
        }

        return computeUnifiedCrossMargin(
            accountQueries.flatMap((query, index) => {
                const dexCollateralToken = markets.data?.[index]?.collateralToken;
                if (dexCollateralToken === undefined || !query.data) return [];
                return [
                    {
                        collateralToken: dexCollateralToken,
                        crossMaintenanceMarginUsed: query.data.crossMaintenanceMarginUsed,
                        positions: query.data.assetPositions.map(({ position }) => position),
                    },
                ];
            }),
            spotAccount.data.balances,
            collateralToken,
        );
    }, [accountQueries, coin, markets.data, spotAccount.data]);
}
