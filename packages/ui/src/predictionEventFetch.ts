import { FIREFLY_ROOT_URL, SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

import {
    parsePolymarketEvent,
    type PredictionEventCardData,
    type PredictionEventTarget,
} from '#/predictionEventData.js';

/** Fetch the compact prediction-event card data from Firefly's public prediction API. */
export async function fetchPredictionEvent(
    target: PredictionEventTarget,
    signal?: AbortSignal,
): Promise<PredictionEventCardData | null> {
    const url = new URL('/v1/polymarket/event/detail', FIREFLY_ROOT_URL);
    url.searchParams.set('slug', target.id);

    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Prediction event request failed (${response.status})`);

    return parsePolymarketEvent(await response.json(), target.id, target.multi, SITE_URL_OFFICIAL);
}
