import { parseAsStringEnum } from 'nuqs';

import { toPerpsMarketPath } from '#/components/Perps/marketSelection.js';

const PERPS_TRADE_SIDES = ['long', 'short'] as const;

export type PerpsTradeSide = (typeof PERPS_TRADE_SIDES)[number];

/**
 * `?trade=long|short` on the perps page: a shared link that lands with the order form already
 * open on that side. The page clears it once the form has opened, so a reload does not reopen it.
 */
export const perpsTradeParser = parseAsStringEnum<PerpsTradeSide>([...PERPS_TRADE_SIDES]).withOptions({
    history: 'replace',
    shallow: true,
});

/** The perps page path that opens the order form on `side` for whoever follows the link. */
export function toPerpsTradePath(coin: string, side: PerpsTradeSide): string {
    return `${toPerpsMarketPath(coin)}?trade=${side}`;
}
