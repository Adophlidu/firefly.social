import type { BuybackOffer, RenaissCollectible } from '#/types.js';

/** The collectible fields an offer borrows from `GET cards/:tokenId`. */
export type OfferCardDetail = Pick<
    RenaissCollectible,
    'name' | 'setName' | 'cardNumber' | 'frontImageUrl' | 'backImageUrl'
>;

type OfferNameFields = Pick<BuybackOffer, 'cardName' | 'name'>;
type OfferImageFields = Pick<BuybackOffer, 'frontImageUrl' | 'imageUrl'>;

/** The offer's card name: `cardName`, else the v2 enriched `name`. */
export function getOfferCardName(offer: OfferNameFields): string | null {
    return offer.cardName || offer.name || null;
}

/** The offer's front image: `frontImageUrl`, else the v2 enriched `imageUrl`. */
export function getOfferFrontImageUrl(offer: OfferImageFields): string | null {
    return offer.frontImageUrl || offer.imageUrl || null;
}

/**
 * Whether a buyback offer lacks the card fields a collection cell renders. The backend enriches the
 * v2 offers when it can (2026-10-13); only the rest need the card detail.
 */
export function needsOfferCardDetail(offer: OfferNameFields & OfferImageFields): boolean {
    return !getOfferCardName(offer) || !getOfferFrontImageUrl(offer);
}

/**
 * Fills the card fields an offer is missing from the card detail; a field the offer already has
 * wins. Returns the offer itself without a detail. The BBBV and the tier are not part of the card
 * detail, so they stay as the offer has them.
 */
export function mergeOfferCardDetail(
    offer: BuybackOffer,
    detail: Partial<OfferCardDetail> | null | undefined,
): BuybackOffer {
    if (!detail) return offer;
    return {
        ...offer,
        cardName: getOfferCardName(offer) || detail.name || null,
        setName: offer.setName || detail.setName || null,
        cardNumber: offer.cardNumber || detail.cardNumber || null,
        frontImageUrl: getOfferFrontImageUrl(offer) || detail.frontImageUrl || null,
        backImageUrl: offer.backImageUrl || detail.backImageUrl || null,
    };
}

/** The `tokenId`s whose card detail the offers need, once each, in offer order. */
export function getOfferCardDetailTokenIds(offers: readonly BuybackOffer[]): string[] {
    return [...new Set(offers.filter((offer) => needsOfferCardDetail(offer)).map((offer) => offer.tokenId))];
}

/** One card-detail query of `getOfferCardDetailTokenIds`, as the apps read it. */
export interface OfferCardDetailState {
    detail: Partial<OfferCardDetail> | null | undefined;
    isPending: boolean;
}

/**
 * Merges the card details (`states[i]` belongs to `tokenIds[i]`) into the offers, and lists the
 * cards whose detail is still loading.
 */
export function applyOfferCardDetails(
    offers: readonly BuybackOffer[],
    tokenIds: readonly string[],
    states: readonly OfferCardDetailState[],
): { offers: BuybackOffer[]; pendingTokenIds: ReadonlySet<string> } {
    const byTokenId = new Map(tokenIds.map((tokenId, index) => [tokenId, states[index]]));
    return {
        offers: offers.map((offer) => mergeOfferCardDetail(offer, byTokenId.get(offer.tokenId)?.detail)),
        pendingTokenIds: new Set(tokenIds.filter((tokenId) => byTokenId.get(tokenId)?.isPending)),
    };
}
