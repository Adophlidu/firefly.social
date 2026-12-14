import { usdtBaseUnitsToUsd } from '@dimensiondev/renaiss/formatUsdtBaseUnits';
import { sumCardsValue } from '@dimensiondev/renaiss/sumCardsValue';
import { hasQueryFailed, isQueryFirstAttempt } from '@dimensiondev/utils/queryAttempt';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import { useMemo } from 'react';

import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { getBuybackOffersQueryOptions } from '#/queries/renaiss/getBuybackOffersQueryOptions.js';
import { getRenaissFundingQueryOptions } from '#/queries/renaiss/getRenaissFundingQueryOptions.js';
import { getRenaissOwnedCardsQueryOptions } from '#/queries/renaiss/getRenaissOwnedCardsQueryOptions.js';

const ZERO = new BigNumber(0);

/**
 * Value of the Cards account in USD, the formula apps/web uses too:
 * - `cash`: the account's USDT balance (`null` while unknown, 0 without an account);
 * - `cardsValue`: BBBV of the owned cards loaded so far plus the cards still in their buyback
 *   window, deduped by `tokenId`;
 * - `portfolio`: `cash + cardsValue`, `null` while cash is unknown (loading or funding failed) or
 *   the card lists are still loading. A failed card list counts as 0 and sets `isCardsError`, so a
 *   Renaiss error on the offers never hides the cash.
 *
 * Only loaded pages are valued; `isValuePartial` says the value misses pages or a failed list.
 * `hasAccount` is false while the Renaiss account has no hosted EOA; a hosted EOA whose setup
 * (Permit2) is still running already holds deposits.
 */
export function useCardsPortfolioValue() {
    const account = useRenaissAccount();
    const safe = account.accountAddress;

    const funding = useQuery(getRenaissFundingQueryOptions(safe));
    const cards = useInfiniteQuery(getRenaissOwnedCardsQueryOptions(safe));
    const offers = useInfiniteQuery(getBuybackOffersQueryOptions(safe));

    const { value: cardsValue } = useMemo(
        () =>
            sumCardsValue(
                cards.data?.pages.flatMap((page) => page.cards) ?? [],
                offers.data?.pages.flatMap((page) => page.offers) ?? [],
            ),
        [cards.data, offers.data],
    );

    // Loading means the first fetch: a list whose fetch failed (settled or still retrying) counts
    // as 0 right away, so the cash is not hidden for every retry. The queries stay pending while
    // disabled (no hosted EOA), hence the hosted EOA check.
    const isCardsLoading = !!safe && (isQueryFirstAttempt(cards) || isQueryFirstAttempt(offers));
    const isLoading = account.isLoading || (!!safe && isQueryFirstAttempt(funding)) || isCardsLoading;
    const isCardsError = hasQueryFailed(cards) || hasQueryFailed(offers);

    if (!safe && !account.isLoading && !account.isError) {
        return {
            cash: ZERO,
            cardsValue: ZERO,
            portfolio: ZERO,
            isLoading: false,
            isValuePartial: false,
            isCardsError: false,
            hasAccount: false,
        };
    }

    const cash = usdtBaseUnitsToUsd(funding.data?.balances.safeUsdt);

    return {
        cash,
        cardsValue,
        portfolio: cash && !isCardsLoading ? cash.plus(cardsValue) : null,
        isLoading,
        isValuePartial: isCardsError || cards.hasNextPage || offers.hasNextPage,
        isCardsError,
        hasAccount: account.canDeposit,
    };
}
