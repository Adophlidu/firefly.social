import { createIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { formatTrendingToken } from '#/helpers/formatTrendingToken.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { TrendingTokensResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

const DEFAULT_TOP_SEARCH_POOLS = 10;

export async function getTopSearchTokens({ indicator }: { indicator?: PageIndicator } = {}) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/token/topsearch', {
        pools: DEFAULT_TOP_SEARCH_POOLS,
    });
    const response = await fireflySessionHolder.fetch<TrendingTokensResponse>(url);
    const data = resolveFireflyResponseData(response);

    const formattedData = Array.isArray(data) ? data.map((item) => formatTrendingToken(item, 'h24')) : [];

    const currentIndicator = createIndicator(indicator);

    return createPageable(formattedData, currentIndicator);
}
