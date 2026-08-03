import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';

import { toRawPerpsCoin } from '@/components/Perps/perpsCoin.js';

export function toPerpsMarketPath(coin: string) {
    const market = `${toRawPerpsCoin(coin)}-USDC`;
    return `/perpetuals/${encodeURIComponent(market)}`;
}

export async function openPerpsMarketOnWeb(coin: string) {
    await iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
        path: toPerpsMarketPath(coin),
    });
}
