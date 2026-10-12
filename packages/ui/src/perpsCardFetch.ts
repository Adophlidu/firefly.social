import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

import { parsePerpsMarket, type PerpsCardData, type PerpsCardTarget, perpsDexOf } from '#/perpsCardData.js';

const HYPERLIQUID_INFO_URL = 'https://api.hyperliquid.xyz/info';

/** Fetch the perps market card data from Hyperliquid's public info API. */
export async function fetchPerpsCard(target: PerpsCardTarget, signal?: AbortSignal): Promise<PerpsCardData | null> {
    const dex = perpsDexOf(target.coin);
    const response = await fetch(HYPERLIQUID_INFO_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dex ? { type: 'metaAndAssetCtxs', dex } : { type: 'metaAndAssetCtxs' }),
        signal,
    });
    if (!response.ok) throw new Error(`Perps market request failed (${response.status})`);

    return parsePerpsMarket(await response.json(), target.coin, SITE_URL_OFFICIAL);
}
