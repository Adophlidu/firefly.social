import { resolvePolymarketResponse } from '@dimensiondev/polymarket/resolvePolymarketResponse';
import type { TopHoldersResponse } from '@dimensiondev/polymarket/types';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import { POLYMARKET_DATA_API_DOMAIN } from '#/providers/prediction/polymarket/constants.js';

interface Options {
    ids: string[];
    limit?: number;
    minBalance?: number;
    signal?: AbortSignal;
}

export async function getTopHolders({ ids, limit, minBalance, signal }: Options) {
    const url = urlcat(POLYMARKET_DATA_API_DOMAIN, '/holders', {
        market: ids.join(','),
        limit,
        minBalance,
    });
    const response = await fetchJson<TopHoldersResponse | null>(url, { signal });
    if (!response) return [];

    return resolvePolymarketResponse(response);
}
