import type { BuybackOffer } from '#/types.js';

/** Stable key of an offer: `checkoutId ?? settlementId ?? tokenId`. */
export function getBuybackOfferKey(offer: Pick<BuybackOffer, 'checkoutId' | 'settlementId' | 'tokenId'>) {
    return offer.checkoutId ?? offer.settlementId ?? offer.tokenId;
}
