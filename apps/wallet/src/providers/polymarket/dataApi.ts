import { POLYMARKET_DATA_API_ROOT_URL } from '@dimensiondev/constants/static';
import { APP_BASE_PATH } from '@dimensiondev/envs/wallet';
import urlcat from 'urlcat';
import type { Address } from 'viem';

import { Fetch } from '#/lib/Fetch.js';

interface FetchJsonResult<T> {
    status: number;
    data: T;
    ok: boolean;
    raw?: Response;
}

export interface PolymarketUserValueResponse {
    data: {
        proxy_wallet: string;
        value: number;
    } | null;
}

class PolymarketDataEndpoint extends Fetch {
    async getUserValue(user: Address): Promise<FetchJsonResult<PolymarketUserValueResponse>> {
        const url = urlcat('/v2/value', { user });
        return this.get<PolymarketUserValueResponse>(url);
    }
}

export const polymarketDataEndpoint = new PolymarketDataEndpoint({
    // Browser: use same-origin proxy to avoid CORS.
    // Server: call data-api directly.
    baseURL: typeof window === 'undefined' ? POLYMARKET_DATA_API_ROOT_URL : `${APP_BASE_PATH}/api/polymarket-data`,
});
