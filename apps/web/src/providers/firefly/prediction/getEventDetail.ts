import type { Locale } from '@dimensiondev/enums';
import { PredictionPlatform } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils';
import { cache } from 'react';

import {
    formatPolymarketEvent,
    mergeSportGroupedMarkets,
} from '@/providers/firefly/prediction/formatEvents.js';
import { getSportEventDetail } from '@/providers/firefly/prediction/getSportEventDetail.js';
import { getPolymarketEvent } from '@/providers/prediction/polymarket/getEvent.js';
import type { BetsEventDataForUI } from '@/types/prediction.js';

interface Options {
    id: string;
    isMutil: boolean;
    locale?: Locale;
}

export const getEventDetail = cache(async function getEventDetail(
    platform: PredictionPlatform,
    { id, isMutil, locale }: Options,
): Promise<BetsEventDataForUI | null> {
    switch (platform) {
        case PredictionPlatform.Polymarket: {
            const detail = await getPolymarketEvent({ slug: id, locale });
            if (!detail) return null;
            const formatted = formatPolymarketEvent(detail);
            if (!formatted.sportData?.gameId) return formatted;

            try {
                const sportDetail = await getSportEventDetail(id, locale);
                // Plumb child event ids onto sportData so position lookups can batch
                // parent + children — a user's position may live on a child event and
                // querying the parent id alone misses it (matches iOS, FW-7899).
                // Set before the merge; mergeSportGroupedMarkets preserves sportData.
                if (sportDetail?.childEventIds?.length && formatted.sportData) {
                    formatted.sportData = { ...formatted.sportData, childEventIds: sportDetail.childEventIds };
                }
                if (sportDetail?.groupedMarkets?.length) {
                    return mergeSportGroupedMarkets(formatted, sportDetail);
                }
            } catch {}

            return formatted;
        }
        default:
            safeUnreachable(platform);
            return null;
    }
});