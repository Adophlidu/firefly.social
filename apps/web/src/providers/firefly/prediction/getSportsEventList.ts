import type { Response } from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { PolymarketSportsListRequest, PolymarketSportsListResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getSportsEventList(body: PolymarketSportsListRequest) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/polymarket/sports/list', { locale: body.locale });
    const response = await fireflySessionHolder.fetch<Response<PolymarketSportsListResponse>>(url, {
        method: 'POST',
        body: JSON.stringify(body),
    });
    const data = resolveFireflyResponseData(response);
    if (!data) {
        return {
            timezone: body.timezone || 'UTC',
            live: [],
            today: [],
            tomorrow: [],
            afterTomorrow: [],
            afterThreeDays: [],
            closed: [],
        } satisfies PolymarketSportsListResponse;
    }
    return data;
}
