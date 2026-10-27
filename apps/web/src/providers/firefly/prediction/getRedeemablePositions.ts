import type { Locale } from '@dimensiondev/enums';

import { getPositionsV3 } from '#/providers/firefly/prediction/getPositionsV3.js';
import type { PolymarketPositionV2Data } from '#/providers/types/Firefly.js';

/** Resolved, unredeemed positions (winners and losers), first 200 only. */
export async function getRedeemablePositions({
    address,
    eventId,
    locale,
}: {
    address: string;
    eventId?: string;
    locale?: Locale;
}): Promise<PolymarketPositionV2Data[]> {
    const { positions } = await getPositionsV3({
        address,
        status: 'REDEEMABLE',
        limit: 200,
        eventId,
        sortBy: 'CURRENT_VALUE',
        sortDirection: 'DESC',
        locale,
    });
    return positions;
}
