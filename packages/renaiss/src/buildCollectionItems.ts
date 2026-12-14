import { getBuybackOfferKey } from '#/getBuybackOfferKey.js';
import { getOfferCardName, getOfferFrontImageUrl } from '#/mergeOfferCardDetail.js';
import { sortCardsByBbbv } from '#/sortCardsByBbbv.js';
import type { BuybackOffer, CollectionCard, CollectionItem, RenaissOwnedCard } from '#/types.js';

function isBuybackOffer(source: RenaissOwnedCard | BuybackOffer): source is BuybackOffer {
    return 'buybackAuthorization' in source;
}

/** The fields a collection cell renders, from an owned card or a buyback offer. */
export function toCollectionCard(source: RenaissOwnedCard | BuybackOffer): CollectionCard {
    if (isBuybackOffer(source)) {
        return {
            tokenId: source.tokenId,
            name: getOfferCardName(source),
            setName: source.setName ?? null,
            frontImageUrl: getOfferFrontImageUrl(source),
            backImageUrl: source.backImageUrl ?? null,
            buybackBaseValueInUsd: source.buybackBaseValueInUsd ?? null,
            tier: source.tier ?? null,
        };
    }
    return {
        tokenId: source.tokenId,
        name: source.name ?? source.pokemonName ?? null,
        setName: source.setName ?? null,
        frontImageUrl: source.frontImageUrl ?? null,
        backImageUrl: source.backImageUrl ?? null,
        buybackBaseValueInUsd: source.buybackBaseValueInUsd ?? null,
        tier: source.tier ?? null,
    };
}

function sortItems(items: CollectionItem[]) {
    return sortCardsByBbbv(items, {
        getBbbv: (item) => item.card.buybackBaseValueInUsd,
        getName: (item) => item.card.name,
    });
}

/**
 * The Cards collection list: cards with a buyback offer first (still sellable), then the other owned
 * cards; each group by BBBV descending, then name A-Z, cards without a BBBV last. A card is listed
 * once per `tokenId`: an offer wins over the owned copy, and the first of duplicates is kept.
 */
export function buildCollectionItems(
    cards: readonly RenaissOwnedCard[],
    offers: readonly BuybackOffer[],
): CollectionItem[] {
    const seen = new Set<string>();

    const offered: CollectionItem[] = [];
    for (const offer of offers) {
        if (seen.has(offer.tokenId)) continue;
        seen.add(offer.tokenId);
        offered.push({ key: `offer-${getBuybackOfferKey(offer)}`, card: toCollectionCard(offer), offer });
    }

    const owned: CollectionItem[] = [];
    for (const card of cards) {
        if (seen.has(card.tokenId)) continue;
        seen.add(card.tokenId);
        owned.push({ key: `card-${card.tokenId}`, card: toCollectionCard(card), offer: null });
    }

    return [...sortItems(offered), ...sortItems(owned)];
}
