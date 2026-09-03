import { FIREFLY_ROOT_URL, SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

import { parseCexTokenDetail, parseDexTokenDetail, type TokenCardData, type TokenCardTarget } from '#/tokenCardData.js';

/** Fetch the compact token stat card data from Firefly's public token API. */
export async function fetchTokenCard(target: TokenCardTarget, signal?: AbortSignal): Promise<TokenCardData | null> {
    if (target.kind === 'cex') {
        const url = new URL('/v2/token/single_token', FIREFLY_ROOT_URL);
        url.searchParams.set('coingecko_id', target.coingeckoId);

        const response = await fetch(url, { signal });
        if (!response.ok) throw new Error(`Token request failed (${response.status})`);

        return parseCexTokenDetail(await response.json(), target.coingeckoId, SITE_URL_OFFICIAL);
    }

    const url = new URL('/v1/dex/coin/detail', FIREFLY_ROOT_URL);
    url.searchParams.set('chainId', String(target.chainId));
    url.searchParams.set('address', target.address);

    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Token request failed (${response.status})`);

    return parseDexTokenDetail(await response.json(), target.chainId, target.address, SITE_URL_OFFICIAL);
}
