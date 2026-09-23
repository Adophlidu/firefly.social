import type { Locale, PredictionPlatform } from '@dimensiondev/enums';
import type { Response } from '@dimensiondev/types/firefly';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { resolvePolymarketLocale } from '#/helpers/prediction/resolvePolymarketLocale.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

interface Options {
    platform: PredictionPlatform;
    isFollowing?: boolean;
    size?: number;
    indicator?: PageIndicator;
    conditionIds?: string[];
    tokenIds?: string[];
    startTime?: number;
    endTime?: number;
    locale?: Locale;
}

export async function getBetsTradeList({ indicator, size = 20, locale, ...rest }: Options) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/timeline/bets/market');
    const response = await fireflySessionHolder.fetch<
        Response<{
            result: BetsActivity[];
            cursor?: string;
        }>
    >(url, {
        method: 'POST',
        body: JSON.stringify({
            ...rest,
            size,
            cursor: indicator?.id,
            ...(locale ? { locale: resolvePolymarketLocale(locale) } : {}),
        }),
    });
    const data = resolveFireflyResponseData(response);
    return createPageable(
        data.result,
        createIndicator(indicator),
        data.cursor ? createNextIndicator(indicator, data.cursor) : undefined,
    );
}
