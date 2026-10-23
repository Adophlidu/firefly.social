import { resolvePolymarketResponse } from '@dimensiondev/polymarket/resolvePolymarketResponse';
import type { PolymarketResponse } from '@dimensiondev/polymarket/types';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import { POLYMARKET_DATA_API_DOMAIN } from '#/providers/prediction/polymarket/constants.js';

type LeaderboardUserV2Response = PolymarketResponse<{
    data: {
        user_id: string;
        volume: number;
    } | null;
}>;

/** All-time traded volume. lb-api.polymarket.com is retired; the user's leaderboard row carries it. */
export async function getVolumeTraded(address: string): Promise<number | undefined> {
    const url = urlcat(POLYMARKET_DATA_API_DOMAIN, '/v2/leaderboard', {
        user: address,
        timePeriod: 'ALL',
        orderBy: 'VOL',
    });
    const response = await fetchJson<LeaderboardUserV2Response>(url);
    return resolvePolymarketResponse(response).data?.volume;
}
