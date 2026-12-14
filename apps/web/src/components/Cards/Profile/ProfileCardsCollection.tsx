'use client';

import { buildCollectionItems } from '@dimensiondev/renaiss/buildCollectionItems';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { hasQueryFailed, isQueryFirstAttempt } from '@dimensiondev/utils/queryAttempt';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

import { ProfileCardCell } from '#/components/Cards/Profile/ProfileCardCell.js';
import { CardsEmptyState } from '#/components/Cards/shared/CardsEmptyState.js';
import { CardsErrorState } from '#/components/Cards/shared/CardsErrorState.js';
import { useBuybackOffers } from '#/hooks/cards/useBuybackOffers.js';
import { useMyCards } from '#/hooks/cards/useMyCards.js';
import { useOfferCardDetails } from '#/hooks/cards/useOfferCardDetails.js';
import { useRenaissUser } from '#/hooks/cards/useRenaissUser.js';

const GRID_CLASS_NAME = 'grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4';
const SKELETON_COUNT = 8;

interface ProfileCardsCollectionProps {
    address: string;
}

const ProfileCardsSkeleton = memo(function ProfileCardsSkeleton() {
    return (
        <div className={GRID_CLASS_NAME} aria-busy="true" data-testid="profile-cards-skeleton">
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
                <div key={index} className="flex animate-pulse flex-col items-center gap-3">
                    <div className="aspect-[120/203] w-full rounded-lg bg-bg" />
                    <div className="h-6 w-20 rounded-full bg-bg" />
                </div>
            ))}
        </div>
    );
});

/**
 * Collections tab of a wallet profile: the cards the wallet's Renaiss hosted EOA holds, paged with a
 * `Load more` button. The wallet address is resolved to its hosted EOA through `useRenaissUser`.
 * `users/:safe/cards` leaves out the cards inside their buyback window, so the buyback offers are
 * merged in (offers first, each group by BBBV) the way the Cards home collection does.
 */
export const ProfileCardsCollection = memo<ProfileCardsCollectionProps>(function ProfileCardsCollection({ address }) {
    const user = useRenaissUser(address);
    const myCards = useMyCards(user.accountAddress);
    const offers = useBuybackOffers(user.accountAddress);
    const { offers: offersWithDetails } = useOfferCardDetails(offers.offers);
    const items = useMemo(
        () => buildCollectionItems(myCards.cards, offersWithDetails),
        [myCards.cards, offersWithDetails],
    );

    const hasNextPage = myCards.hasNextPage || offers.hasNextPage;
    const isFetchingNextPage = myCards.isFetchingNextPage || offers.isFetchingNextPage;
    const onLoadMore = () => {
        if (myCards.hasNextPage) void myCards.fetchNextPage();
        if (offers.hasNextPage) void offers.fetchNextPage();
    };

    const content = (() => {
        // The skeleton covers the first fetch only: a fetch that failed and is retrying reports the
        // error below instead of "no cards". A disabled user query (not an EVM address) is pending
        // and idle; the card queries only run with a hosted EOA.
        const isUserPending = user.isPending && user.fetchStatus !== 'idle';
        if (isUserPending || (user.hasAccount && (isQueryFirstAttempt(myCards) || isQueryFirstAttempt(offers)))) {
            return <ProfileCardsSkeleton />;
        }
        if (user.isError) return <CardsErrorState onRetry={() => user.refetch()} />;
        if ((hasQueryFailed(myCards) || hasQueryFailed(offers)) && !items.length) {
            return (
                <CardsErrorState
                    onRetry={() => {
                        if (hasQueryFailed(myCards)) void myCards.refetch();
                        if (hasQueryFailed(offers)) void offers.refetch();
                    }}
                />
            );
        }
        if (!items.length) return <CardsEmptyState title={<Trans>No cards yet</Trans>} />;

        return (
            <>
                <div className={GRID_CLASS_NAME}>
                    {items.map(({ key, card }) => (
                        <ProfileCardCell key={key} card={card} />
                    ))}
                </div>
                {hasNextPage ? (
                    <div className="mt-4 flex justify-center">
                        <ClickableButton
                            className="px-3 py-1 text-[13px] font-medium text-main hover:text-highlight"
                            loading={isFetchingNextPage}
                            onClick={onLoadMore}
                        >
                            <Trans>Load more</Trans>
                        </ClickableButton>
                    </div>
                ) : null}
            </>
        );
    })();

    return <div className="px-4 py-3">{content}</div>;
});
