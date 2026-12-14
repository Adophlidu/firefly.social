import { getBuybackOfferKey } from '#/getBuybackOfferKey.js';
import type { BuybackOffer } from '#/types.js';

/**
 * Identifies one price tier of an offer: the offer key plus its `expiresAt`. A buyback offer steps
 * down through tiers (90% → 85% → 50% of the BBBV, each with its own expiry) and the backend serves
 * the current one under the same offer key, so a tier that ran out on screen must not hide the
 * next tier the refetch brings.
 */
export function getBuybackOfferTierKey(
    offer: Pick<BuybackOffer, 'checkoutId' | 'settlementId' | 'tokenId' | 'expiresAt'>,
) {
    return `${getBuybackOfferKey(offer)}:${offer.expiresAt ?? ''}`;
}
