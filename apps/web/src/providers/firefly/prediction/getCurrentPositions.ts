import type { Locale } from '@dimensiondev/enums';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';

import { getPositionsV3, getPositionsV3Cursor } from '#/providers/firefly/prediction/getPositionsV3.js';
import type { PolymarketPositionV2Data } from '#/providers/types/Firefly.js';

/** Open positions that are not redeemable yet; redeemable rows come from getRedeemablePositions. */
export async function getCurrentPositions({
    address,
    indicator,
    limit = 20,
    eventId,
    locale,
}: {
    address: string;
    indicator?: PageIndicator;
    limit?: number;
    eventId?: string;
    locale?: Locale;
}): Promise<Pageable<PolymarketPositionV2Data, PageIndicator>> {
    const cursor = getPositionsV3Cursor(indicator);

    const { positions, nextCursor } = await getPositionsV3({
        address,
        status: 'OPEN',
        cursor,
        limit,
        eventId,
        sortBy: 'CURRENT_VALUE',
        sortDirection: 'DESC',
        locale,
        excludeRedeemable: true,
    });

    return createPageable(
        positions,
        createIndicator(indicator),
        nextCursor ? createNextIndicator(indicator, nextCursor) : undefined,
    );
}
