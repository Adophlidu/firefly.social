import { EMPTY_LIST } from '@dimensiondev/constants';
import type { Locale, PredictionPlatform } from '@dimensiondev/enums';
import type { Response as FireflyResponse } from '@dimensiondev/types/firefly';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { formatPolymarketFromFirefly } from '#/helpers/formatPolymarketFromFirefly.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

interface Options {
    size?: number;
    cursor?: string;
    platforms?: PredictionPlatform[];
    indicator?: PageIndicator;
    locale?: Locale;
    signal?: AbortSignal;
    withSession?: boolean;
}

/**
 * Discover Bets feed. Replaces getDiscoverPredictionList (GET /v2/discover/bets)
 * with the optimized GET /v2/feed/discover/bets endpoint.
 */
export async function getDiscoverBetsFeed(options: Options) {
    // The feed endpoint validates cursor against a strict uuid.offset shape and
    // rejects an empty string, so only forward a non-blank cursor.
    const cursor = options.indicator?.id || options.cursor || undefined;
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/feed/discover/bets', {
        platform: options.platforms?.join(',') || undefined,
        size: options.indicator?.size ?? options.size ?? 20,
        cursor,
    });
    const response = await fireflySessionHolder.fetch<
        FireflyResponse<{
            result: BetsActivity[];
            cursor?: string;
        }>
    >(url, { signal: options.signal }, { withSession: options.withSession });

    const data = resolveFireflyResponseData(response);
    return createPageable(
        data.result.map(formatPolymarketFromFirefly) || EMPTY_LIST,
        createIndicator(options.indicator),
        data?.cursor ? createNextIndicator(options.indicator, data.cursor) : undefined,
    );
}
