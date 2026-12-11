import type { TradeMarker } from '@dimensiondev/kline-core';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { createParser } from 'nuqs';

import { toPerpsMarketPath } from '#/components/Perps/marketSelection.js';

/**
 * `?trader=<0x address>` on the perps page: another trader whose fills the chart draws over the
 * candles. Kept in lower case so one trader is one cache entry; anything that is not an EVM
 * address is ignored. It rides along when the page switches market, so a shared link keeps it.
 */
export const perpsTraderParser = createParser<`0x${string}`>({
    parse: (value) => (isValidAddressEthereum(value) ? (value.toLowerCase() as `0x${string}`) : null),
    serialize: (value) => value,
}).withOptions({ history: 'replace', shallow: true });

/** The perps page path for `coin` with `address`'s trades drawn on the chart. */
export function toPerpsTraderOverlayPath(coin: string, address: string): string {
    return `${toPerpsMarketPath(coin)}?trader=${address.toLowerCase()}`;
}

/** The fields of a Hyperliquid fill the chart markers need. */
interface PerpsMarkerFill {
    coin: string;
    px: string;
    side: string;
    time: number;
}

/**
 * Fills of `coin` as chart markers: `B` fills are buys, `A` fills sells; a fill with an unknown side
 * or a price that is not a finite number is dropped.
 */
export function toPerpsTradeMarkers<T extends PerpsMarkerFill>(
    fills: readonly T[] | undefined,
    coin: string,
    formatLabel: (fill: T) => string,
): TradeMarker[] {
    const markers: TradeMarker[] = [];
    for (const fill of fills ?? []) {
        if (fill.coin !== coin) continue;
        if (fill.side !== 'B' && fill.side !== 'A') continue;
        const price = Number(fill.px);
        if (!Number.isFinite(price)) continue;
        markers.push({
            time: fill.time,
            price,
            side: fill.side === 'B' ? 'buy' : 'sell',
            label: formatLabel(fill),
        });
    }

    return markers;
}
