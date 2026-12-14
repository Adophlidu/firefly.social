import { buildCollectionItems } from '@dimensiondev/renaiss/buildCollectionItems';
import { hasQueryFailed, isQueryFirstAttempt } from '@dimensiondev/utils/queryAttempt';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import { useOfferCardDetails } from '#/hooks/cards/useOfferCardDetails.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { getBuybackOffersQueryOptions } from '#/queries/renaiss/getBuybackOffersQueryOptions.js';
import { getRenaissOwnedCardsQueryOptions } from '#/queries/renaiss/getRenaissOwnedCardsQueryOptions.js';

/**
 * The Cards collection: buyback offers first, then the other owned cards, each by BBBV desc then
 * name A-Z, over the pages loaded so far. `fetchNextPage` loads the next page of every list that
 * has one. Offers without card fields get them from the card detail; `pendingTokenIds` holds the
 * cards whose detail is still loading.
 */
export function useCardsCollection() {
    const account = useRenaissAccount();
    const safe = account.accountAddress;

    const cards = useInfiniteQuery(getRenaissOwnedCardsQueryOptions(safe));
    const offers = useInfiniteQuery(getBuybackOffersQueryOptions(safe));
    const offerList = useMemo(() => offers.data?.pages.flatMap((page) => page.offers) ?? [], [offers.data]);
    const { offers: offersWithDetails, pendingTokenIds } = useOfferCardDetails(offerList);

    const items = useMemo(
        () => buildCollectionItems(cards.data?.pages.flatMap((page) => page.cards) ?? [], offersWithDetails),
        [cards.data, offersWithDetails],
    );

    const { refetch: refetchAccount } = account;
    const { hasNextPage: cardsHasNext, fetchNextPage: fetchNextCards, refetch: refetchCards } = cards;
    const { hasNextPage: offersHasNext, fetchNextPage: fetchNextOffers, refetch: refetchOffers } = offers;

    const fetchNextPage = useCallback(async () => {
        await Promise.all([cardsHasNext ? fetchNextCards() : null, offersHasNext ? fetchNextOffers() : null]);
    }, [cardsHasNext, offersHasNext, fetchNextCards, fetchNextOffers]);

    const refetch = useCallback(async () => {
        if (!safe) {
            await refetchAccount();
            return;
        }
        await Promise.all([refetchCards(), refetchOffers()]);
    }, [safe, refetchAccount, refetchCards, refetchOffers]);

    return {
        items,
        pendingTokenIds,
        // Loading means the first fetch; a fetch that failed and is retrying reports the error,
        // never "no cards". The queries stay pending while disabled, hence the hosted EOA check.
        isLoading: account.isLoading || (!!safe && (isQueryFirstAttempt(cards) || isQueryFirstAttempt(offers))),
        isError: account.isError || hasQueryFailed(cards) || hasQueryFailed(offers),
        refetch,
        hasNextPage: cardsHasNext || offersHasNext,
        fetchNextPage,
        isFetchingNextPage: cards.isFetchingNextPage || offers.isFetchingNextPage,
    };
}
