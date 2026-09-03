import { FIREFLY_ROOT_URL, SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

import {
    parseOpinionTrader,
    parsePolymarketTrader,
    type PredictionTraderCardData,
    type PredictionTraderTarget,
} from '#/predictionTraderData.js';

/** Fetch the compact prediction-trader card data from Firefly's public prediction API. */
export async function fetchPredictionTrader(
    target: PredictionTraderTarget,
    signal?: AbortSignal,
): Promise<PredictionTraderCardData | null> {
    if (target.platform === 'polymarket') {
        const url = new URL('/v1/polymarket/profile/info', FIREFLY_ROOT_URL);
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ wallet: target.address, is_polymarketProxy: true }),
            signal,
        });
        if (!response.ok) throw new Error(`Trader request failed (${response.status})`);
        return parsePolymarketTrader(await response.json(), target.address, SITE_URL_OFFICIAL);
    }

    const url = new URL('/v1/bets/portfolio', FIREFLY_ROOT_URL);
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ wallet: [target.address], is_proxy: false, platform: 'opinion' }),
        signal,
    });
    if (!response.ok) throw new Error(`Trader request failed (${response.status})`);
    return parseOpinionTrader(await response.json(), target.address, SITE_URL_OFFICIAL);
}
