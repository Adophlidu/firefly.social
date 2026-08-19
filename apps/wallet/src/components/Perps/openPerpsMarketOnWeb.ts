import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';

import { toRawPerpsCoin } from '#/components/Perps/perpsCoin.js';

export function toPerpsMarketPath(coin: string, openId?: string) {
    const openQuery = openId ? `&openId=${encodeURIComponent(openId)}` : '';
    return `/perpetuals/${encodeURIComponent(toRawPerpsCoin(coin))}?source=firefly%20wallet${openQuery}`;
}

export async function openPerpsMarketOnWeb(coin: string) {
    await iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
        path: toPerpsMarketPath(coin, crypto.randomUUID()),
    });
}
