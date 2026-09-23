import { EMPTY_LIST } from '@dimensiondev/constants';
import type { Response } from '@dimensiondev/types/firefly';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { PolymarketOpenOrderDetail } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/**
 * No need to paginate for this api, as 500 items will be returned for each page.
 */
export async function getPolymarketOpenOrders(indicator?: PageIndicator) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/polymarket/v1/polymarket/getOpensOrdersList', {
        cursor: indicator?.id ?? '0',
    });
    const response = await fireflySessionHolder.fetchWithSession<
        Response<{
            list: PolymarketOpenOrderDetail[];
            cursor: string | null;
        }>
    >(url, {
        method: 'POST',
    });
    const { list, cursor } = resolveFireflyResponseData(response);
    return createPageable(
        list || EMPTY_LIST,
        createIndicator(indicator),
        cursor ? createNextIndicator(indicator, cursor) : undefined,
    );
}
