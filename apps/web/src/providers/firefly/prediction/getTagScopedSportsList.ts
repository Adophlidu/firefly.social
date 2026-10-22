import type { Locale } from '@dimensiondev/enums';

import { gammaEventsToSportsList } from '#/helpers/prediction/category/gammaEventsToSportsList.js';
import { getGammaEvents } from '#/providers/firefly/prediction/getGammaEvents.js';
import type { PolymarketSportsListResponse } from '#/providers/types/Firefly.js';

/**
 * Sports list scoped to a single gamma tag (e.g. a campaign tag like
 * `lol-worlds-2026`), for the category Games tab when `?tag_slug=` is set.
 * getSportsEventList scopes by league tags only and cannot express this.
 */
export async function getTagScopedSportsList({
    tagSlug,
    locale,
}: {
    tagSlug: string;
    locale?: Locale;
}): Promise<PolymarketSportsListResponse> {
    const events = await getGammaEvents({
        tag_slug: tagSlug,
        limit: 100,
        offset: 0,
        closed: false,
        order: 'startTime',
        ascending: true,
        locale,
    });

    return gammaEventsToSportsList(events, Intl.DateTimeFormat().resolvedOptions().timeZone);
}
