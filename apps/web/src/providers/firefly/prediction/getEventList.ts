import { EMPTY_LIST } from '@dimensiondev/constants';
import type { Locale } from '@dimensiondev/enums';
import type { Response } from '@dimensiondev/types/firefly';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { PolymarketEventListData } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

interface Options {
    slug?: string;
    subSlug?: string;
    indicator?: PageIndicator;
    locale?: Locale;
}

export async function getEventList({ slug, subSlug, indicator, locale }: Options = {}) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/polymarket/event/list', {
        limit: 20,
        active: true,
        archived: false,
        closed: false,
        order: slug === 'new' ? 'startDate' : 'volume24hr',
        ascending: false,
        cursor: indicator?.id || '',
        tag_slug: slug !== 'trending' && slug !== 'new' ? slug : undefined,
        children_tag_slug: subSlug,
        locale,
        // Every caller is a list view; ask the backend to strip heavy fields
        // (description/resolutionSource/series/clobRewards/nested events) it would
        // otherwise ship for the full Gamma object. ~2.5MB → ~0.5MB per page.
        view: 'list',
    });
    const response =
        await fireflySessionHolder.fetch<Response<{ events: PolymarketEventListData[] | null; cursor: string | null }>>(
            url,
        );
    const data = resolveFireflyResponseData(response);
    if (!data?.events) {
        return createPageable<PolymarketEventListData>(EMPTY_LIST, createIndicator(indicator), undefined);
    }

    const currentIndicator = createIndicator(indicator);
    const nextIndicator = data.cursor ? createNextIndicator(indicator, data.cursor, 20) : undefined;

    return createPageable<PolymarketEventListData>(data.events, currentIndicator, nextIndicator);
}
