import { PolymarketRankPeriod } from '@dimensiondev/enums';
import { resolvePolymarketResponse } from '@dimensiondev/polymarket/resolvePolymarketResponse';
import type { PolymarketResponse } from '@dimensiondev/polymarket/types';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import { POLYMARKET_DATA_API_DOMAIN } from '#/providers/prediction/polymarket/constants.js';

type LeaderboardUserV2Response = PolymarketResponse<{
    data: {
        user_id: string;
        pnl: number;
        volume: number;
        rank_pnl?: number | null;
        rank_volume?: number | null;
        user_name?: string;
        profile_image?: string;
    } | null;
}>;

export interface PolymarketUserRank {
    pnl: number;
    volume: number;
    pnlRank?: number;
    volumeRank?: number;
    userName?: string;
    avatarUrl?: string;
}

// The Firefly rank endpoint maps the periods the same way; Polymarket has no yearly board.
const TIME_PERIODS: Record<PolymarketRankPeriod, string> = {
    [PolymarketRankPeriod.OneDay]: 'day',
    [PolymarketRankPeriod.OneWeek]: 'week',
    [PolymarketRankPeriod.OneMonth]: 'month',
    [PolymarketRankPeriod.OneYear]: 'all',
    [PolymarketRankPeriod.All]: 'all',
};

/** One trader's place on the global leaderboard, or null when they have no activity in the period. */
export async function getUserRank(
    proxyAddress: string,
    period: PolymarketRankPeriod,
): Promise<PolymarketUserRank | null> {
    const url = urlcat(POLYMARKET_DATA_API_DOMAIN, '/v2/leaderboard', {
        user: proxyAddress,
        timePeriod: TIME_PERIODS[period],
    });
    const { data } = resolvePolymarketResponse(await fetchJson<LeaderboardUserV2Response>(url));
    if (!data) return null;

    return {
        pnl: data.pnl,
        volume: data.volume,
        pnlRank: data.rank_pnl || undefined,
        volumeRank: data.rank_volume || undefined,
        userName: data.user_name || undefined,
        avatarUrl: data.profile_image || undefined,
    };
}
