import { queryOptions } from '@tanstack/react-query';

import { campaign } from '#/app/gta6/campaign.js';
import { GTA6_EVENT_FALLBACK_PERIOD, GTA6_EVENT_NAME } from '#/app/gta6/constants.js';
import { formatMarketEvent, type PolymarketEvent } from '#/app/gta6/helpers/formatMarketEvent.js';
import { resolveActivityPeriod } from '#/app/gta6/helpers/resolveActivityPeriod.js';

const ONE_MINUTE = 60_000;

/** The event period follows the backend activity, so ops can move it without a release. */
export const periodQueryOptions = queryOptions({
    queryKey: ['gta6', 'period'],
    staleTime: 5 * ONE_MINUTE,
    queryFn: async ({ signal }) => {
        const activity = await campaign.requestFireflyApi<{ start_time: string; end_time: string } | null>(
            '/v1/activity/info',
            { query: { name: GTA6_EVENT_NAME }, auth: false, allowNullData: true, signal },
        );
        return resolveActivityPeriod(activity, GTA6_EVENT_FALLBACK_PERIOD);
    },
});

/**
 * A featured market, shared by its card and the live ticker. Fetched without a locale: the design
 * keeps market titles and options in their original English in every language.
 */
export function marketQueryOptions(slug: string) {
    return queryOptions({
        queryKey: ['gta6', 'market', slug],
        staleTime: ONE_MINUTE,
        refetchInterval: ONE_MINUTE,
        queryFn: async ({ signal }) => {
            const event = await campaign.requestFireflyApi<PolymarketEvent>('/v1/polymarket/event/detail', {
                query: { slug },
                auth: false,
                signal,
            });
            return formatMarketEvent(event);
        },
    });
}
