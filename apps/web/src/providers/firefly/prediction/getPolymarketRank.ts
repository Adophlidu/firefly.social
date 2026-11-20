import type { PolymarketRankOrder, PolymarketRankPeriod } from '@dimensiondev/enums';
import type { Response } from '@dimensiondev/types/firefly';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { resolvePolymarketLeaderboardAvatars } from '#/helpers/resolvePolymarketLeaderboardAvatars.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { settings } from '#/settings/index.js';

export interface PolymarketRankItem {
    polymarketUserName?: string;
    /** The trader's own Polymarket avatar, when they uploaded one. */
    polymarketAvatarUrl?: string;
    owner: string;
    wallet: string;
    proxy?: string;
    displayInfo?: {
        avatarUrl?: string | null;
        ensHandle?: string | null;
        fireflyAvatarUrl?: string | null;
        fireflyName?: string | null;
        fireflyUid?: string | null;
    };
    followingSources?: unknown[];
    pnl?: string | number;
    pnl_rate?: string | number;
    volume?: string | number;
    rank?: number;
}

interface PolymarketRankResponse {
    result: PolymarketRankItem[];
    /** Raw official leaderboard pages, passed through as-is; may be absent or change shape. */
    leaderboard?: unknown;
    cursor?: string;
}

export interface GetPolymarketRankParams {
    is_following?: boolean;
    period: PolymarketRankPeriod;
    order: PolymarketRankOrder;
    address?: string[];
    limit?: number;
    cursor?: string;
}

export async function getPolymarketRank(
    params: GetPolymarketRankParams,
    indicator?: PageIndicator,
): Promise<ReturnType<typeof createPageable<PolymarketRankItem, PageIndicator>>> {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/polymarket/rank');
    const response = await fireflySessionHolder.fetch<Response<PolymarketRankResponse>>(url, {
        method: 'POST',
        body: JSON.stringify({
            is_following: params.is_following ?? false,
            period: params.period,
            order: params.order,
            address: params.address,
            limit: params.limit ?? 50,
            cursor: indicator?.id || params.cursor,
        }),
    });

    const data = resolveFireflyResponseData(response);

    const avatars = resolvePolymarketLeaderboardAvatars(data.leaderboard);
    const result = (data.result || []).map((item) => {
        const polymarketAvatarUrl = avatars.get((item.proxy || item.owner || '').toLowerCase());
        return polymarketAvatarUrl ? { ...item, polymarketAvatarUrl } : item;
    });

    return createPageable(
        result,
        createIndicator(indicator),
        data.cursor ? createNextIndicator(indicator, data.cursor) : undefined,
    );
}
