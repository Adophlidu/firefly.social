'use client';

import { perpsAccountQueryOptions, type PerpsAddress, usePerpsClient } from '@dimensiondev/perps-react';
import type { UserFundingResponse } from '@nktkas/hyperliquid/api/info';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { STALE_TIMES } from '#/constants/query.js';
import {
    collectPerpsUserFunding,
    PERPS_FUNDING_WINDOW_MS,
    pickPerpsPredictedFundings,
    summarizePerpsFundingHistory,
    sumPerpsUserFunding,
} from '#/helpers/perps/perpsFunding.js';

/** Three pages cover a week of hourly payments on up to ~8 markets; past that the total is partial. */
const MAX_USER_FUNDING_PAGES = 3;
const NO_ADDRESS: PerpsAddress = '0x0000000000000000000000000000000000000000';

interface Options {
    /** Raw Hyperliquid coin: `BTC`, `xyz:NVDA`. */
    coin: string;
    address?: PerpsAddress;
    /** The panel is open: nothing is requested before. */
    enabled: boolean;
}

/**
 * What the funding panel shows, fetched from Hyperliquid's info API only while the panel is open
 * and cached by react-query so reopening it is free:
 * - `predictedFundings` (one request for every market, shared across markets, 1 min),
 * - `fundingHistory` for this coin over 7 days (one request, 10 min),
 * - `userFunding` over 7 days, only when the signed-in account holds this market (1-3 pages, 5 min).
 * The position itself comes from the account query the perps page already keeps live.
 */
export function usePerpsFundingDetails({ coin, address, enabled }: Options) {
    const client = usePerpsClient();
    const dex = coin.includes(':') ? coin.slice(0, coin.indexOf(':')) : '';

    const predictedQuery = useQuery({
        queryKey: ['hyperliquid', 'predicted-fundings'],
        queryFn: ({ signal }) => client.info.predictedFundings(signal),
        enabled,
        staleTime: STALE_TIMES.MINUTE_1,
    });

    const historyQuery = useQuery({
        queryKey: ['hyperliquid', 'funding-history', coin],
        queryFn: ({ signal }) =>
            client.info.fundingHistory({ coin, startTime: Date.now() - PERPS_FUNDING_WINDOW_MS }, signal),
        enabled,
        staleTime: STALE_TIMES.MINUTE_10,
    });

    const accountQuery = useQuery({
        ...perpsAccountQueryOptions(client, address ?? NO_ADDRESS, dex),
        enabled: enabled && !!address,
    });
    const position = useMemo(() => {
        const found = accountQuery.data?.assetPositions.find((item) => item.position.coin === coin)?.position;
        return found && Number(found.szi) !== 0 ? found : undefined;
    }, [accountQuery.data, coin]);
    const hasPosition = !!position;

    const userFundingQuery = useQuery({
        queryKey: ['hyperliquid', 'user-funding', address?.toLowerCase(), '7d'],
        queryFn: ({ signal }) =>
            collectPerpsUserFunding(
                (startTime): Promise<UserFundingResponse> =>
                    client.info.userFunding({ user: address ?? NO_ADDRESS, startTime }, signal),
                Date.now() - PERPS_FUNDING_WINDOW_MS,
                MAX_USER_FUNDING_PAGES,
            ),
        enabled: enabled && !!address && hasPosition,
        staleTime: STALE_TIMES.MINUTE_5,
    });

    const predicted = useMemo(() => pickPerpsPredictedFundings(predictedQuery.data, coin), [coin, predictedQuery.data]);
    const history = useMemo(() => summarizePerpsFundingHistory(historyQuery.data), [historyQuery.data]);
    const userFunding = useMemo(
        () =>
            userFundingQuery.data
                ? {
                      ...sumPerpsUserFunding(userFundingQuery.data.entries, coin),
                      complete: userFundingQuery.data.complete,
                  }
                : undefined,
        [coin, userFundingQuery.data],
    );

    return {
        predicted,
        isPredictedLoading: predictedQuery.isLoading,
        history,
        isHistoryLoading: historyQuery.isLoading,
        isHistoryError: historyQuery.isError,
        position,
        userFunding,
        isUserFundingLoading: userFundingQuery.isLoading,
    };
}
