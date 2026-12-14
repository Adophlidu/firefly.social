import type { BuybackOffer } from '#/types.js';

/** Whether an offer's `expiresAt` has passed; an offer without one (or with an unparsable one) never expires here. */
export function isBuybackOfferExpired(offer: Pick<BuybackOffer, 'expiresAt'>, now = Date.now()) {
    if (!offer.expiresAt) return false;
    const expiresAt = new Date(offer.expiresAt).getTime();
    return Number.isFinite(expiresAt) && expiresAt <= now;
}
