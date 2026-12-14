'use client';

import { buildCollectionItems } from '@dimensiondev/renaiss/buildCollectionItems';
import { formatUsdtBaseUnits } from '@dimensiondev/renaiss/formatUsdtBaseUnits';
import { getBuybackOfferKey } from '@dimensiondev/renaiss/getBuybackOfferKey';
import type { BuybackOffer } from '@dimensiondev/renaiss/types';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { hasQueryFailed, isQueryFirstAttempt } from '@dimensiondev/utils/queryAttempt';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { CardsEmptyState } from '#/components/Cards/shared/CardsEmptyState.js';
import { CardsErrorState } from '#/components/Cards/shared/CardsErrorState.js';
import { CardsSectionHeading } from '#/components/Cards/shared/CardsSectionHeading.js';
import { CARDS_BLOCK_BACKGROUND } from '#/components/Cards/shared/cardsSurfaces.js';
import { CollectionCardCell } from '#/components/Cards/shared/CollectionCardCell.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { useAcceptBuyback } from '#/hooks/cards/useAcceptBuyback.js';
import { useBuybackOffers } from '#/hooks/cards/useBuybackOffers.js';
import { useMyCards } from '#/hooks/cards/useMyCards.js';
import { useOfferCardDetails } from '#/hooks/cards/useOfferCardDetails.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';

const GRID_CLASS = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3';

/**
 * After a sale the sold card leaves the grid and the next offer's Accept button can land under the
 * cursor; every Accept stays disabled this long so a second click does not sell another card.
 */
export const ACCEPT_COOLDOWN_MS = 1500;

function CollectionSkeleton() {
    return (
        <div className={GRID_CLASS} data-testid="my-collections-loading" aria-hidden>
            {Array.from({ length: 3 }, (_, index) => (
                <div
                    key={index}
                    className={cn('flex animate-pulse flex-col gap-3 rounded-2xl p-4', CARDS_BLOCK_BACKGROUND)}
                >
                    <div className="aspect-square w-full rounded-lg bg-lightBg" />
                    <div className="h-4 w-3/4 rounded bg-lightBg" />
                    <div className="h-5 w-1/2 rounded bg-lightBg" />
                    <div className="h-[67px] rounded-lg bg-lightBg" />
                </div>
            ))}
        </div>
    );
}

export const MyCollectionsSection = memo(function MyCollectionsSection() {
    const { t } = useLingui();
    const account = useRenaissAccount();
    const { isLoggedIn, accountAddress } = account;
    const offersQuery = useBuybackOffers(accountAddress);
    const cardsQuery = useMyCards(accountAddress);
    const { offers, pendingTokenIds } = useOfferCardDetails(offersQuery.offers);

    // Offers (still sellable) first, then the rest of the cards; each group by BBBV desc, name A-Z.
    const items = useMemo(() => buildCollectionItems(cardsQuery.cards, offers), [offers, cardsQuery.cards]);

    const { accept, acceptingKey } = useAcceptBuyback({ accountAddress });
    const [coolingDown, setCoolingDown] = useState(false);
    const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(
        () => () => {
            if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
        },
        [],
    );

    const onAccept = useCallback(
        (offer: BuybackOffer) => {
            if (cooldownTimerRef.current) return;
            void accept(offer, {
                onSuccess: (result) => {
                    const amount = formatUsdtBaseUnits(result.totalAmountInUsdt);
                    enqueueSuccessMessage(t`Sold for ${amount}`);
                    setCoolingDown(true);
                    cooldownTimerRef.current = setTimeout(() => {
                        cooldownTimerRef.current = null;
                        setCoolingDown(false);
                    }, ACCEPT_COOLDOWN_MS);
                },
            });
        },
        [accept, t],
    );

    const hasNextPage = offersQuery.hasNextPage || cardsQuery.hasNextPage;
    const isFetchingNextPage = offersQuery.isFetchingNextPage || cardsQuery.isFetchingNextPage;
    const onShowMore = () => {
        if (offersQuery.hasNextPage) void offersQuery.fetchNextPage();
        if (cardsQuery.hasNextPage) void cardsQuery.fetchNextPage();
    };

    let body;
    if (!isLoggedIn) {
        body = (
            <CardsEmptyState
                title={<Trans>Log in to see your collection</Trans>}
                action={
                    <ClickableButton
                        className="h-9 rounded-full bg-main px-5 text-sm font-semibold text-primaryBottom transition-opacity hover:opacity-80"
                        onClick={() => openLoginModalWithGuard()}
                    >
                        <Trans>Log in</Trans>
                    </ClickableButton>
                }
            />
        );
    } else if (
        isQueryFirstAttempt(account) ||
        (accountAddress && (isQueryFirstAttempt(offersQuery) || isQueryFirstAttempt(cardsQuery)))
    ) {
        // The skeleton covers the first fetch only: a fetch that failed and is retrying (TanStack
        // backs off and pauses retries in a hidden tab) reports the error below instead of "no cards".
        // Disabled queries stay pending too, hence the hosted EOA check.
        body = <CollectionSkeleton />;
    } else if (hasQueryFailed(account)) {
        body = <CardsErrorState onRetry={() => void account.refetch()} />;
    } else if (accountAddress && (hasQueryFailed(offersQuery) || hasQueryFailed(cardsQuery)) && !items.length) {
        body = (
            <CardsErrorState
                onRetry={() => {
                    if (hasQueryFailed(offersQuery)) void offersQuery.refetch();
                    if (hasQueryFailed(cardsQuery)) void cardsQuery.refetch();
                }}
            />
        );
    } else if (!accountAddress) {
        // Signed in, but createAccount never ran (or the hosted EOA is not set up yet).
        body = (
            <CardsEmptyState
                title={<Trans>You don’t have a Cards account yet</Trans>}
                description={<Trans>Connect on a pack page or make a deposit to create one.</Trans>}
            />
        );
    } else if (!items.length) {
        body = (
            <CardsEmptyState
                title={<Trans>You have no cards yet</Trans>}
                description={<Trans>Rip a pack from Live Gacha to start your collection.</Trans>}
            />
        );
    } else {
        body = (
            <div className="flex flex-col gap-4">
                <div className={GRID_CLASS}>
                    {items.map(({ key, card, offer }) => (
                        <CollectionCardCell
                            key={key}
                            card={card}
                            offer={offer}
                            onAccept={onAccept}
                            accepting={!!offer && acceptingKey === getBuybackOfferKey(offer)}
                            acceptDisabled={coolingDown}
                            detailLoading={pendingTokenIds.has(card.tokenId)}
                        />
                    ))}
                </div>
                {hasNextPage ? (
                    <div className="flex justify-center">
                        <ClickableButton
                            loading={isFetchingNextPage}
                            className="h-10 rounded-full border border-line bg-primaryBottom px-6 text-sm font-semibold text-main transition-colors hover:bg-bg"
                            onClick={onShowMore}
                        >
                            <Trans>Show more</Trans>
                        </ClickableButton>
                    </div>
                ) : null}
            </div>
        );
    }

    return (
        <section aria-labelledby="cards-my-collections" className="flex flex-col gap-4">
            <CardsSectionHeading id="cards-my-collections">
                <Trans>My Collections</Trans>
            </CardsSectionHeading>
            {body}
        </section>
    );
});
