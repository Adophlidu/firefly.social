import { usdtBaseUnitsToUsd } from '@dimensiondev/renaiss/formatUsdtBaseUnits';
import { sumCardsValue } from '@dimensiondev/renaiss/sumCardsValue';
import { isQueryFirstAttempt } from '@dimensiondev/utils/queryAttempt';
import { useMemo } from 'react';

import { useBuybackOffers } from '#/hooks/cards/useBuybackOffers.js';
import { useMyCards } from '#/hooks/cards/useMyCards.js';
import { useRenaissFunding } from '#/hooks/cards/useRenaissFunding.js';

/**
 * Portfolio of a Renaiss hosted EOA, the one formula every surface uses:
 * - `cash`: the account's USDT balance in USD (`null` while unknown);
 * - `cardsValue`: the BBBV of the owned cards loaded so far plus the cards still in their buyback
 *   window (offers), deduped by `tokenId`;
 * - `portfolio`: `cash + cardsValue`, `null` while cash or the card lists are unknown;
 * - `cardsCount`: the backend total of owned cards when it sends one, otherwise the loaded count,
 *   plus the offers; `hasMore` means it is a lower bound (more pages exist).
 *
 * Only loaded pages are valued (the backend has no portfolio total yet); `isValuePartial` says so.
 * The queries are the ones the pull and buyback flows invalidate, so the values refresh after them.
 */
export function useRenaissPortfolioValue(safe: string | null | undefined) {
    const funding = useRenaissFunding(safe);
    const myCards = useMyCards(safe);
    const offers = useBuybackOffers(safe);

    const { value: cardsValue, offerCount } = useMemo(
        () => sumCardsValue(myCards.cards, offers.offers),
        [myCards.cards, offers.offers],
    );

    const cash = usdtBaseUnitsToUsd(funding.data?.balances.safeUsdt);
    // Loading means the first fetch: a list whose fetch failed (settled or still retrying) counts
    // as 0 right away, so the cash is not hidden for every retry. The queries stay pending while
    // disabled (no hosted EOA), hence the hosted EOA check.
    const isCardsLoading = !!safe && (isQueryFirstAttempt(myCards) || isQueryFirstAttempt(offers));
    const isLoading = (!!safe && isQueryFirstAttempt(funding)) || isCardsLoading;
    const portfolio = cash && !isCardsLoading ? cash.plus(cardsValue) : null;

    const cardsCount = (myCards.total ?? myCards.cards.length) + offerCount;
    const hasMore = (myCards.total === undefined && myCards.hasNextPage) || offers.hasNextPage;

    return {
        cash,
        cardsValue,
        portfolio,
        isLoading,
        isCardsLoading,
        cardsCount,
        hasMore,
        isValuePartial: myCards.hasNextPage || offers.hasNextPage,
    };
}
