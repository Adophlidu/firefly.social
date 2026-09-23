import { EMPTY_LIST } from '@dimensiondev/constants';
import type { Locale, PredictionPlatform, SourceInURL } from '@dimensiondev/enums';
import type { Response as FireflyResponse } from '@dimensiondev/types/firefly';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { formatPolymarketFromFirefly } from '#/helpers/formatPolymarketFromFirefly.js';
import { resolvePolymarketLocale } from '#/helpers/prediction/resolvePolymarketLocale.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

interface Options {
    platformFollowing?: SourceInURL | 'all';
    indicator?: PageIndicator;
    size?: number;
    locale?: Locale;
    platforms?: PredictionPlatform[];
    signal?: AbortSignal;
}

/**
 * Following Bets feed. Replaces getFollowingPredictionList (POST /v1/timeline/bets)
 * with the optimized POST /v2/feed/following/bets endpoint.
 */
export async function getFollowingBetsFeed({
    platformFollowing = 'all',
    indicator,
    platforms,
    size = 20,
    locale,
    signal,
}: Options) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/feed/following/bets');
    const response = await fireflySessionHolder.fetchWithSession<
        FireflyResponse<{
            result: BetsActivity[];
            cursor?: string;
        }>
    >(url, {
        method: 'POST',
        signal,
        body: JSON.stringify({
            platformFollowing,
            size,
            ...(locale ? { locale: resolvePolymarketLocale(locale) } : {}),
            platform: !platforms || platforms.length > 1 ? undefined : platforms[0],
            cursor: indicator?.id,
        }),
    });
    const data = resolveFireflyResponseData(response);

    return createPageable(
        data?.result.map(formatPolymarketFromFirefly) || EMPTY_LIST,
        createIndicator(indicator),
        data?.cursor ? createNextIndicator(indicator, data.cursor) : undefined,
    );
}
