import { PredictionPlatform } from '@dimensiondev/enums';
import { queryOptions } from '@tanstack/react-query';

import { STALE_TIMES } from '#/constants/query.js';
import { getEventDetail } from '#/providers/firefly/prediction/getEventDetail.js';

/**
 * A featured market, shared by its card and the live ticker.
 *
 * Fetched without a locale: the design keeps market titles and options in their original
 * English in every language. That also means a key of its own, because the event detail page
 * caches the localized event under the shared prediction key.
 */
export function gta6MarketQueryOptions(slug: string) {
    return queryOptions({
        queryKey: ['gta6-event', 'market', slug],
        staleTime: STALE_TIMES.MINUTE_1,
        refetchInterval: STALE_TIMES.MINUTE_1,
        queryFn: () => getEventDetail(PredictionPlatform.Polymarket, { id: slug, isMutil: false }),
    });
}

export function formatGta6Percent(value: number) {
    if (value > 0 && value < 1) return '<1%';
    return `${Math.round(value)}%`;
}
