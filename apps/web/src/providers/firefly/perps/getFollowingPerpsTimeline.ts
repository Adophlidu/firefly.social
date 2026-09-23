import { EMPTY_LIST } from '@dimensiondev/constants';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { PerpsActivityTimeline } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getFollowingPerpsTimeline(
    coin: string | undefined,
    indicator?: PageIndicator,
    size = 25,
    signal?: AbortSignal,
) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/timeline/perps');
    const response = await fireflySessionHolder.fetchWithSession<PerpsActivityTimeline>(url, {
        method: 'POST',
        signal,
        body: JSON.stringify({
            platformFollowing: 'all',
            coin,
            size,
            cursor: indicator?.id,
        }),
    });

    const data = resolveFireflyResponseData(response);

    return createPageable(
        data?.result || EMPTY_LIST,
        createIndicator(indicator),
        data?.cursor ? createNextIndicator(indicator, data.cursor) : undefined,
    );
}
