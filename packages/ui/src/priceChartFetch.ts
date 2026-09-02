import { FIREFLY_ROOT_URL } from '@dimensiondev/constants/static';

import {
    parseMarketChartPrices,
    PRICE_CHART_RANGE_DAYS,
    type PriceChartRange,
    type PriceRecord,
} from '#/priceChartSeries.js';

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export async function fetchPriceChartSeries(
    coinId: string,
    range: PriceChartRange,
    signal?: AbortSignal,
): Promise<PriceRecord[]> {
    const url = new URL('/v2/token/token_market_chart', FIREFLY_ROOT_URL);
    url.searchParams.set('coingecko_id', coinId);
    url.searchParams.set('vs_currency', 'usd');
    url.searchParams.set('days', String(PRICE_CHART_RANGE_DAYS[range]));

    const response = await fetch(url, { signal });
    if (!response.ok) {
        throw new Error(`Price chart request failed (${response.status})`);
    }

    const body: unknown = await response.json();
    const data = isPlainObject(body) && isPlainObject(body.data) ? body.data : isPlainObject(body) ? body : null;
    if (!data) return [];
    return parseMarketChartPrices(data.prices);
}
