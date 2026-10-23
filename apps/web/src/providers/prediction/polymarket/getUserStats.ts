import { resolvePolymarketResponse } from '@dimensiondev/polymarket/resolvePolymarketResponse';
import type { PolymarketResponse } from '@dimensiondev/polymarket/types';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import { POLYMARKET_DATA_API_DOMAIN } from '#/providers/prediction/polymarket/constants.js';

type UserStatsV2Response = PolymarketResponse<{
    data: {
        proxy_wallet: string;
        trades: number;
        biggest_win: number;
    };
}>;

export async function getUserStats(proxyAddress: string): Promise<number | undefined> {
    const url = urlcat(POLYMARKET_DATA_API_DOMAIN, '/v2/user-stats', {
        user: proxyAddress,
    });
    const response = await fetchJson<UserStatsV2Response>(url);
    return resolvePolymarketResponse(response).data?.biggest_win;
}
