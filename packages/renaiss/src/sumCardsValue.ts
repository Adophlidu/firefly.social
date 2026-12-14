import { BigNumber } from 'bignumber.js';

import { centsToUsd } from '#/formatUsdCents.js';

interface ValuedCard {
    tokenId?: string | null;
    /** Cents. */
    buybackBaseValueInUsd?: BigNumber.Value | null;
}

/**
 * Value of a hosted EOA's cards in USD: the BBBV of the owned cards plus the BBBV of the cards still in
 * their buyback window (offers), which `users/:safe/cards` does not list. Offers are deduped by
 * `tokenId` against the owned cards and each other; cards without a BBBV count as 0.
 * `offerCount` is the number of offers that were added on top of the owned cards.
 */
export function sumCardsValue(owned: readonly ValuedCard[], offers: readonly ValuedCard[]) {
    const seen = new Set<string>();
    let value = new BigNumber(0);
    let offerCount = 0;

    for (const card of owned) {
        if (card.tokenId) seen.add(card.tokenId);
        value = value.plus(centsToUsd(card.buybackBaseValueInUsd) ?? 0);
    }

    for (const offer of offers) {
        if (offer.tokenId) {
            if (seen.has(offer.tokenId)) continue;
            seen.add(offer.tokenId);
        }
        offerCount += 1;
        value = value.plus(centsToUsd(offer.buybackBaseValueInUsd) ?? 0);
    }

    return { value, offerCount };
}
