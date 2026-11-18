import { EMPTY_LIST } from '@dimensiondev/constants';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { PerpsActivityTimeline } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/** Discover Perps feed (GET /v2/feed/discover/perps): Hyperliquid trades across the whole market. */
export async function getDiscoverPerpsFeed(indicator?: PageIndicator, size = 20, signal?: AbortSignal) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/feed/discover/perps', {
        size,
        // The endpoint validates the cursor against a strict uuid.offset shape and rejects an empty string.
        cursor: indicator?.id || undefined,
    });
    const response = await fireflySessionHolder.fetch<PerpsActivityTimeline>(url, { signal });
    const data = resolveFireflyResponseData(response);

    return createPageable(
        data?.result || EMPTY_LIST,
        createIndicator(indicator),
        data?.cursor ? createNextIndicator(indicator, data.cursor) : undefined,
    );
}
