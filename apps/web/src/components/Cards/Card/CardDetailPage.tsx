'use client';

import { splitCardName } from '@dimensiondev/renaiss/getCardDisplayName';
import type { RenaissCardDetail } from '@dimensiondev/renaiss/types';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { CardDetailHeader } from '#/components/Cards/Card/CardDetailHeader.js';
import { CardDetailSkeleton } from '#/components/Cards/Card/CardDetailSkeleton.js';
import { CardFlipViewer } from '#/components/Cards/Card/CardFlipViewer.js';
import { CardInfoPanel } from '#/components/Cards/Card/CardInfoPanel.js';
import { CardsErrorState } from '#/components/Cards/shared/CardsErrorState.js';
import { NotFound } from '#/components/NotFound.js';
import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { getCard } from '#/providers/firefly/cards/getCard.js';
import { hasCollectible, isCardNotFoundError } from '#/providers/firefly/cards/getCardPageData.js';

/** `#161 Articuno` when the card number and character are known, the full name otherwise. */
export function getCardShortTitle(
    collectible: Pick<RenaissCardDetail['collectible'], 'cardNumber' | 'pokemonName' | 'name' | 'setName'>,
) {
    if (collectible.cardNumber && collectible.pokemonName)
        return `#${collectible.cardNumber} ${collectible.pokemonName}`;
    // The card read sends only the full slab name; the header shows its short part, as the design does.
    return splitCardName(collectible.name, collectible.setName).title;
}

interface CardDetailPageProps {
    tokenId: string;
    /** The server-rendered detail, when the page could fetch it. */
    initialCard?: RenaissCardDetail | null;
}

export const CardDetailPage = memo(function CardDetailPage({ tokenId, initialCard }: CardDetailPageProps) {
    const { data, error, isLoading, refetch } = useQuery({
        queryKey: CARDS_QUERY_KEYS.card(tokenId),
        queryFn: () => getCard(tokenId),
        initialData: hasCollectible(initialCard) ? initialCard : undefined,
        staleTime: 1000 * 60,
        retry: (failureCount, reason) => !isCardNotFoundError(reason) && failureCount < 2,
    });

    if (isLoading) return <CardDetailSkeleton />;

    if (isCardNotFoundError(error) || (!error && !hasCollectible(data))) {
        return <NotFound text={<Trans>No card found.</Trans>} />;
    }

    if (!hasCollectible(data)) {
        return (
            <div className="min-h-dvh">
                <CardDetailHeader tokenId={tokenId} />
                <CardsErrorState className="mx-4 md:mx-6" onRetry={() => refetch()} />
            </div>
        );
    }

    const { collectible } = data;

    return (
        <div className="min-h-dvh">
            <CardDetailHeader tokenId={tokenId} title={getCardShortTitle(collectible)} />
            <div className="flex flex-col gap-2 px-4 pb-6 md:flex-row md:items-start md:gap-4 md:px-6">
                <CardFlipViewer
                    frontImageUrl={collectible.frontImageUrl}
                    backImageUrl={collectible.backImageUrl}
                    name={collectible.name}
                />
                <CardInfoPanel card={data} />
            </div>
        </div>
    );
});
