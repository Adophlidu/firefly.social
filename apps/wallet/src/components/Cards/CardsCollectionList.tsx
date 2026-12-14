import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { getBuybackOfferKey } from '@dimensiondev/renaiss/getBuybackOfferKey';
import type { BuybackOffer } from '@dimensiondev/renaiss/types';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useState } from 'react';
import { useInView } from 'react-cool-inview';

import { CardsCollectionCell } from '#/components/Cards/CardsCollectionCell.js';
import { CardsCellSkeletons, CardsListState } from '#/components/Cards/CardsListState.js';
import {
    CARDS_PACK_TYPE_FILTERS_ENABLED,
    type CardsPackType,
    CardsPackTypeChips,
} from '#/components/Cards/CardsPackTypeChips.js';
import { getCardDetailPath, openCardsOnWeb } from '#/components/Cards/openCardsOnWeb.js';
import { useAcceptCardsBuyback } from '#/hooks/cards/useAcceptCardsBuyback.js';
import { useCardsCollection } from '#/hooks/cards/useCardsCollection.js';

interface Props {
    /** Cells shown at first; more appear `pageStep` at a time through `Show more`. Omit for infinite scroll. */
    limit?: number;
    pageStep?: number;
    /** Renders the `Infinite` / `Limited` chips (still gated by `CARDS_PACK_TYPE_FILTERS_ENABLED`). */
    showFilters?: boolean;
    className?: string;
}

const DEFAULT_PAGE_STEP = 5;

/**
 * The Cards collection (owned cards plus the ones still in their buyback window, offers first):
 * the cells with Accept, every load state, and paging. With `limit` (wallets home) a `Show more`
 * button reveals `pageStep` more cells and fetches the next pages when the loaded ones run out;
 * without it (Portfolio page) the next pages load as the end of the list scrolls into view.
 */
export const CardsCollectionList = memo(function CardsCollectionList({
    limit,
    pageStep = DEFAULT_PAGE_STEP,
    showFilters = false,
    className,
}: Props) {
    const { items, pendingTokenIds, isLoading, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
        useCardsCollection();
    const { accept, acceptingKey } = useAcceptCardsBuyback();
    const [visibleCount, setVisibleCount] = useState(limit ?? Number.POSITIVE_INFINITY);
    // Owned cards carry no pack type yet, so the selection does not filter anything until the
    // backend adds one (see CARDS_PACK_TYPE_FILTERS_ENABLED).
    const [packType, setPackType] = useState<CardsPackType>('infinite');

    const onOpen = useCallback((tokenId: string) => openCardsOnWeb(getCardDetailPath(tokenId)), []);
    const onAccept = useCallback((offer: BuybackOffer) => void accept(offer), [accept]);

    const visibleItems = items.slice(0, visibleCount);
    const canShowMore = items.length > visibleCount || hasNextPage;

    const showMore = useCallback(() => {
        const next = visibleCount + pageStep;
        setVisibleCount(next);
        if (items.length < next && hasNextPage && !isFetchingNextPage) void fetchNextPage();
    }, [visibleCount, pageStep, items.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

    // Infinite mode: the sentinel under the last cell loads the next pages.
    const infinite = limit === undefined;
    const { observe, inView } = useInView<HTMLDivElement>({ rootMargin: '0px 0px 200px 0px' });
    useEffect(() => {
        if (infinite && inView && hasNextPage && !isFetchingNextPage) void fetchNextPage();
    }, [infinite, inView, hasNextPage, isFetchingNextPage, fetchNextPage]);

    let content;
    if (isLoading) {
        content = <CardsCellSkeletons count={limit ? Math.min(limit, 2) : 2} />;
    } else if (isError) {
        content = (
            <CardsListState
                action="retry"
                message={<Trans>Failed to load your cards</Trans>}
                onRetry={() => void refetch()}
            />
        );
    } else if (!items.length) {
        content = <CardsListState message={<Trans>You have no cards yet</Trans>} />;
    } else {
        content = (
            <>
                <ul className="flex w-full flex-col gap-4">
                    {visibleItems.map((item) => (
                        <li key={item.key}>
                            <CardsCollectionCell
                                item={item}
                                onOpen={onOpen}
                                onAccept={onAccept}
                                accepting={!!item.offer && acceptingKey === getBuybackOfferKey(item.offer)}
                                acceptDisabled={acceptingKey !== null}
                                detailLoading={pendingTokenIds.has(item.card.tokenId)}
                            />
                        </li>
                    ))}
                </ul>
                {infinite ? (
                    <div ref={observe} className="flex h-10 items-center justify-center">
                        {isFetchingNextPage ? <LoadingIcon size={16} /> : null}
                    </div>
                ) : canShowMore ? (
                    <button
                        type="button"
                        disabled={isFetchingNextPage}
                        className="mt-4 inline-flex h-9 items-center gap-1.5 self-start rounded-full bg-ui-v2-surface-base px-3 text-sm font-medium text-ui-v2-text-primary duration-100 hover:opacity-80 disabled:opacity-60"
                        onClick={showMore}
                    >
                        <Trans>Show more</Trans>
                        {isFetchingNextPage ? <LoadingIcon size={14} /> : <ChevronDownIcon width={14} height={14} />}
                    </button>
                ) : null}
            </>
        );
    }

    // The list states sit outside the padded wrapper so Collections and History share one height.
    if (!isLoading && (isError || !items.length)) return content;

    return (
        <div className={cn('flex w-full flex-col px-4 pb-6 pt-3', className)}>
            {showFilters && CARDS_PACK_TYPE_FILTERS_ENABLED ? (
                <CardsPackTypeChips value={packType} onChange={setPackType} className="mb-4" />
            ) : null}
            {content}
        </div>
    );
});
