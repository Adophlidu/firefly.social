import type { Locale } from '@dimensiondev/enums';
import { toPolymarketPositionSortBy } from '@dimensiondev/polymarket/positionsV3';
import type { PolymarketV2PositionSortBy, PolymarketV2PositionSortDirection } from '@dimensiondev/types/firefly';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';

import { getPositionsV3, getPositionsV3Cursor } from '#/providers/firefly/prediction/getPositionsV3.js';
import type { PolymarketPositionV2Data } from '#/providers/types/Firefly.js';

export async function getClosedPositions({
    address,
    indicator,
    limit = 20,
    eventId,
    sortBy,
    locale,
    sortDirection,
}: {
    address: string;
    indicator?: PageIndicator;
    limit?: number;
    eventId?: string;
    locale?: Locale;
    sortBy?: PolymarketV2PositionSortBy;
    sortDirection?: PolymarketV2PositionSortDirection;
}): Promise<Pageable<PolymarketPositionV2Data, PageIndicator>> {
    const cursor = getPositionsV3Cursor(indicator);

    const { positions, nextCursor } = await getPositionsV3({
        address,
        status: 'CLOSED',
        cursor,
        limit,
        eventId,
        sortBy: toPolymarketPositionSortBy(sortBy),
        sortDirection: sortDirection ?? 'DESC',
        locale,
    });

    return createPageable(
        positions,
        createIndicator(indicator),
        nextCursor ? createNextIndicator(indicator, nextCursor) : undefined,
    );
}
