import { PredictionPlatform } from '@dimensiondev/enums';
import { resolvePolymarketResponse } from '@dimensiondev/polymarket/resolvePolymarketResponse';
import type { PolymarketEventResponse } from '@dimensiondev/polymarket/types';
import { fetchJson } from '@dimensiondev/workers-shared/helpers/fetchJson.js';
import { safeUnreachable } from '@dimensiondev/workers-shared/helpers/unreachable.js';
import { urlcat } from '@dimensiondev/workers-shared/helpers/urlcat.js';
import type { Context } from 'hono';

import { POLYMARKET_MARKET_API_DOMAIN } from '#/prediction/constants.js';

async function getPolymarketEventBySlug(slug: string, c: Context) {
    const url = urlcat(POLYMARKET_MARKET_API_DOMAIN, `/events/slug/${slug}`, {
        slug,
    });
    const response = await fetchJson<PolymarketEventResponse>(url, {
        context: c,
    });
    return resolvePolymarketResponse(response);
}

export async function getEventDetail(platform: PredictionPlatform, { id }: { id: string }, c: Context) {
    switch (platform) {
        case PredictionPlatform.Polymarket:
            return getPolymarketEventBySlug(id, c);
        default:
            safeUnreachable(platform);
            return null;
    }
}
