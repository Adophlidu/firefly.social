import { POLYMARKET_POSITION_DUST_THRESHOLD } from '@dimensiondev/constants/static';
import type { Locale } from '@dimensiondev/enums';
import {
    collectPolymarketPositionsV3,
    createPolymarketPositionsV3Query,
    type PolymarketPositionSortBy,
    type PolymarketPositionStatus,
    type PolymarketPositionsV3Page,
} from '@dimensiondev/polymarket/positionsV3';
import type { PolymarketV2PositionSortDirection, Response } from '@dimensiondev/types/firefly';
import type { PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { resolvePolymarketLocale } from '#/helpers/prediction/resolvePolymarketLocale.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { PolymarketPositionV2Data } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/**
 * The v3 cursor a page indicator carries. Infinite queries rebuild the indicator from its id alone
 * (`createIndicator(undefined, pageParam)`, index 0), so read the id, not the index; the first page
 * has no cursor (`''`, or `'0'` from a default indicator).
 */
export function getPositionsV3Cursor(indicator: PageIndicator | undefined): string | undefined {
    const id = indicator?.id;
    return id && id !== '0' ? id : undefined;
}

export async function getPositionsV3({
    address,
    status,
    cursor,
    limit,
    eventId,
    sortBy,
    sortDirection,
    locale,
    excludeRedeemable = false,
}: {
    address: string;
    status: PolymarketPositionStatus;
    cursor?: string | null;
    limit: number;
    eventId?: string;
    sortBy?: PolymarketPositionSortBy;
    sortDirection?: PolymarketV2PositionSortDirection;
    locale?: Locale;
    /** OPEN also returns resolved rows that are not redeemed yet; drop them and refill the page. */
    excludeRedeemable?: boolean;
}): Promise<{ positions: PolymarketPositionV2Data[]; nextCursor: string | null }> {
    return collectPolymarketPositionsV3(
        async (page) => {
            const url = urlcat(
                settings.FIREFLY_ROOT_URL,
                '/v3/polymarket/current/positions',
                createPolymarketPositionsV3Query({
                    user: address,
                    status,
                    cursor: page.cursor,
                    limit: page.limit,
                    eventId,
                    sortBy,
                    sortDirection,
                    locale: resolvePolymarketLocale(locale),
                    dustThreshold: POLYMARKET_POSITION_DUST_THRESHOLD,
                }),
            );
            const response = await fireflySessionHolder.fetch<Response<PolymarketPositionsV3Page>>(url);
            return resolveFireflyResponseData(response);
        },
        { cursor, limit, excludeRedeemable },
    );
}
