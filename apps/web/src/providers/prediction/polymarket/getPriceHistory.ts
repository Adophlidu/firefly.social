import { resolvePolymarketResponse } from '@dimensiondev/polymarket/resolvePolymarketResponse';
import type { PolymarketPriceHistory, PolymarketResponse, PriceHistoryInterval } from '@dimensiondev/polymarket/types';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import { POLYMARKET_DATA_API_DOMAIN } from '#/providers/prediction/polymarket/constants.js';

interface Options {
    market: string;
    startTs?: number;
    endTs?: number;
    /** A preset window ending now; takes precedence over startTs/endTs. */
    interval?: PriceHistoryInterval;
    fidelity?: number; // in minutes
    signal?: AbortSignal;
}

type PriceHistoryResponse = PolymarketResponse<{
    data: Array<{
        timestamp: number;
        price: number;
    }>;
}>;

// The Data API rejects a start→end span longer than 15 days, so a longer window
// is fetched as consecutive slices.
export const POLYMARKET_PRICE_HISTORY_MAX_WINDOW_SEC = 15 * 86400;

async function fetchPriceHistory(query: Record<string, string | number | undefined>, signal?: AbortSignal) {
    const url = urlcat(POLYMARKET_DATA_API_DOMAIN, '/v2/prices-history', query);
    const response = await fetchJson<PriceHistoryResponse>(url, { signal });
    return resolvePolymarketResponse(response).data;
}

export async function getPriceHistory({
    market,
    startTs,
    endTs,
    interval,
    fidelity,
    signal,
}: Options): Promise<{ history: PolymarketPriceHistory[] }> {
    const bucketSeconds = fidelity ? fidelity * 60 : undefined;

    const slices: Array<{ start?: number; end?: number }> = [];
    if (interval || startTs === undefined) {
        slices.push({ start: startTs, end: endTs });
    } else {
        const end = endTs ?? Math.floor(Date.now() / 1000);
        for (let start = startTs; start < end; start += POLYMARKET_PRICE_HISTORY_MAX_WINDOW_SEC) {
            slices.push({ start, end: Math.min(start + POLYMARKET_PRICE_HISTORY_MAX_WINDOW_SEC, end) });
        }
    }

    const pages = await Promise.all(
        slices.map((slice) =>
            fetchPriceHistory(
                interval ? { tokenId: market, interval, bucketSeconds } : { tokenId: market, ...slice, bucketSeconds },
                signal,
            ),
        ),
    );

    // Adjacent slices can both report the point on their shared boundary.
    const prices = new Map<number, number>();
    for (const point of pages.flat()) prices.set(point.timestamp, point.price);

    return {
        history: [...prices.entries()].sort((a, b) => a[0] - b[0]).map(([t, p]) => ({ t, p })),
    };
}
