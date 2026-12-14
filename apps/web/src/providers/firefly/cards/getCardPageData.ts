import type { RenaissCardDetail } from '@dimensiondev/renaiss/types';
import { cache } from 'react';

import { FireflyApiDataError } from '#/constants/error.js';
import { getCard } from '#/providers/firefly/cards/getCard.js';

/** Token ids are decimal bigint strings; anything else is a 400 from the backend. */
export function isValidCardTokenId(tokenId: string) {
    return /^\d+$/.test(tokenId);
}

/** `cards/:tokenId` answers 404 `COLLECTIBLE_NOT_FOUND` for an unknown id and 400 for a malformed one. */
export function isCardNotFoundError(error: unknown) {
    if (!(error instanceof FireflyApiDataError)) return false;
    return error.status === 404 || error.status === 400 || error.dataCode === 'COLLECTIBLE_NOT_FOUND';
}

export function hasCollectible(card: RenaissCardDetail | null | undefined): card is RenaissCardDetail {
    return !!card?.collectible?.tokenId;
}

type CardPageData = { card: RenaissCardDetail; notFound: false } | { card: null; notFound: boolean };

/**
 * The card detail for `generateMetadata` and the page, fetched once per request. `notFound` is set
 * only when the backend says the card does not exist; other failures leave the client to retry.
 */
export const getCardPageData = cache(async (tokenId: string): Promise<CardPageData> => {
    if (!isValidCardTokenId(tokenId)) return { card: null, notFound: true };

    try {
        const card = await getCard(tokenId);
        return hasCollectible(card) ? { card, notFound: false } : { card: null, notFound: true };
    } catch (error) {
        return { card: null, notFound: isCardNotFoundError(error) };
    }
});
