import { centsToUsd } from '#/formatUsdCents.js';
import { usdtBaseUnitsToUsd } from '#/formatUsdtBaseUnits.js';
import type { BuybackOffer } from '#/types.js';

/**
 * The community offer as a fraction of the BBBV (`0.85` = 85%): the instant price
 * (`buybackAmountInUsdt`, 18-decimal USDT) over `buybackBaseValueInUsd` (cents). `null` when
 * either side is missing or the BBBV is zero.
 */
export function getCommunityOfferRate(
    offer: Pick<BuybackOffer, 'buybackAmountInUsdt' | 'buybackBaseValueInUsd'> | null | undefined,
): number | null {
    const amount = usdtBaseUnitsToUsd(offer?.buybackAmountInUsdt);
    const bbbv = centsToUsd(offer?.buybackBaseValueInUsd);
    if (!amount || !bbbv || bbbv.isZero()) return null;
    return amount.dividedBy(bbbv).decimalPlaces(4).toNumber();
}
