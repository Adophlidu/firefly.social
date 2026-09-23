import { resolvePolymarketResponse } from '@dimensiondev/polymarket/resolvePolymarketResponse';
import type { VolumeTradedResponse } from '@dimensiondev/polymarket/types';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import { POLYMARKET_LAB_API_DOMAIN } from '#/providers/prediction/polymarket/constants.js';

export async function getVolumeTraded(address: string) {
    const url = urlcat(POLYMARKET_LAB_API_DOMAIN, '/volume', {
        window: 'all',
        limit: 1,
        address,
    });
    const response = await fetchJson<VolumeTradedResponse>(url);
    return resolvePolymarketResponse(response);
}
