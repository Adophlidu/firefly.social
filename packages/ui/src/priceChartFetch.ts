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

function unwrapFireflyData(body: unknown): Record<string, unknown> | null {
    if (!isPlainObject(body)) return null;
    return isPlainObject(body.data) ? body.data : body;
}

/** CoinGecko image.small/thumb/large from Firefly `single_token` (same source as token pages). */
export function parseTokenLogoUrl(value: unknown): string | undefined {
    if (!isPlainObject(value)) return undefined;

    for (const key of ['small', 'thumb', 'large'] as const) {
        const url = value[key];
        if (typeof url === 'string' && url) return url;
    }

    return undefined;
}

const tokenLogoCache = new Map<string, string>();

export async function fetchPriceChartTokenLogo(coinId: string, signal?: AbortSignal): Promise<string | undefined> {
    const cached = tokenLogoCache.get(coinId);
    if (cached) return cached;

    const url = new URL('/v2/token/single_token', FIREFLY_ROOT_URL);
    url.searchParams.set('coingecko_id', coinId);

    const response = await fetch(url, { signal });
    if (!response.ok) {
        throw new Error(`Token logo request failed (${response.status})`);
    }

    const data = unwrapFireflyData(await response.json());
    const logoUrl = parseTokenLogoUrl(data?.image);
    if (logoUrl) tokenLogoCache.set(coinId, logoUrl);
    return logoUrl;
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

    const data = unwrapFireflyData(await response.json());
    if (!data) return [];
    return parseMarketChartPrices(data.prices);
}
