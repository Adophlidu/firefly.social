import { POLYMARKET_DATA_API_ROOT_URL } from '@dimensiondev/constants/static';
import urlcat from 'urlcat';
import type { Address } from 'viem';

import { fetchJson } from '#/helpers/fetchJson.js';
import { logger } from '#/libs/Logger.js';

interface PolymarketUserValueResponse {
    data: {
        proxy_wallet: string;
        value: number;
    } | null;
}

export async function getPolymarketUserValue(user: Address) {
    const baseURL = typeof window === 'undefined' ? POLYMARKET_DATA_API_ROOT_URL : '/api/polymarket-data';
    const url = urlcat(baseURL, '/v2/value', { user });

    try {
        const response = await fetchJson<PolymarketUserValueResponse>(url);
        return response.data?.value ?? 0;
    } catch (error) {
        logger.error('Error fetching polymarket user value', { error, user });
        return 0;
    }
}
