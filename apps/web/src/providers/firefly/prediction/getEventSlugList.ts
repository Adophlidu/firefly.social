import type { Response } from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { PolymarketEventSlugListData } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getEventSlugList() {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/polymarket/slugs/list');
    const response = await fireflySessionHolder.fetch<Response<PolymarketEventSlugListData[]>>(url);
    return resolveFireflyResponseData(response);
}

export async function getEventSlugListForWeb() {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/polymarket/web/slugs/list');
    const response = await fireflySessionHolder.fetch<Response<PolymarketEventSlugListData[]>>(url);
    return resolveFireflyResponseData(response);
}
