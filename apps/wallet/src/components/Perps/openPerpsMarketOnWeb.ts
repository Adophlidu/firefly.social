import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';

import { toRawPerpsCoin } from '#/components/Perps/perpsCoin.js';

export function toPerpsMarketPath(coin: string) {
    return `/perpetuals/${encodeURIComponent(toRawPerpsCoin(coin))}`;
}

export async function openPerpsMarketOnWeb(coin: string) {
    await iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
        path: toPerpsMarketPath(coin),
    });
}
