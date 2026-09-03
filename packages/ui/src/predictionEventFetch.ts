import { FIREFLY_ROOT_URL, SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

import {
    parseOpinionEvent,
    parsePolymarketEvent,
    type PredictionEventCardData,
    type PredictionEventTarget,
} from '#/predictionEventData.js';

/** Fetch the compact prediction-event card data from Firefly's public prediction API. */
export async function fetchPredictionEvent(
    target: PredictionEventTarget,
    signal?: AbortSignal,
): Promise<PredictionEventCardData | null> {
    if (target.platform === 'polymarket') {
        const url = new URL('/v1/polymarket/event/detail', FIREFLY_ROOT_URL);
        url.searchParams.set('slug', target.id);

        const response = await fetch(url, { signal });
        if (!response.ok) throw new Error(`Prediction event request failed (${response.status})`);

        return parsePolymarketEvent(await response.json(), target.id, target.multi, SITE_URL_OFFICIAL);
    }

    const url = new URL('/v1/opinion/market/detail', FIREFLY_ROOT_URL);
    url.searchParams.set('topicId', target.id);
    url.searchParams.set('isMutil', target.multi ? '1' : '0');

    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Prediction event request failed (${response.status})`);

    return parseOpinionEvent(await response.json(), target.id, target.multi, SITE_URL_OFFICIAL);
}
