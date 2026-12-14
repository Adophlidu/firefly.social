'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { ArrowRightIcon } from '@dimensiondev/icons/ArrowRightIcon';
import { type CardPack, CardPackStage } from '@dimensiondev/renaiss/types';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import { memo, type RefObject, useCallback, useEffect, useRef, useState } from 'react';

import { PackCard } from '#/components/Cards/Home/PackCard.js';
import { CardsEmptyState } from '#/components/Cards/shared/CardsEmptyState.js';
import { CardsErrorState } from '#/components/Cards/shared/CardsErrorState.js';
import { CardsSectionHeading } from '#/components/Cards/shared/CardsSectionHeading.js';
import { CARDS_BLOCK_BACKGROUND } from '#/components/Cards/shared/cardsSurfaces.js';
import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getCardPacks } from '#/providers/firefly/cards/getCardPacks.js';

const PACK_LIMIT = 20;
/** The first packs load their tier strip immediately; the rest wait until they scroll into view. */
const EAGER_PACKS = 3;

/** Live packs, cheapest first; archived packs never show here. */
function sortPacks(packs: CardPack[]) {
    return packs
        .filter((pack) => pack.stage !== CardPackStage.Archived)
        .sort((a, b) => new BigNumber(a.priceInUsdt || 0).comparedTo(new BigNumber(b.priceInUsdt || 0)) ?? 0);
}

function useRowArrows(ref: RefObject<HTMLDivElement | null>, itemCount: number) {
    const [edges, setEdges] = useState({ start: true, end: true });

    const measure = useCallback(() => {
        const element = ref.current;
        if (!element) return;
        const max = element.scrollWidth - element.clientWidth;
        setEdges({ start: element.scrollLeft <= 1, end: max <= 1 || element.scrollLeft >= max - 1 });
    }, [ref]);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        measure();
        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, [ref, measure, itemCount]);

    const page = useCallback(
        (direction: -1 | 1) => {
            const element = ref.current;
            if (!element) return;
            element.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: 'smooth' });
        },
        [ref],
    );

    return { ...edges, measure, page };
}

function PackCardSkeleton() {
    return (
        <div
            aria-hidden
            className={cn(
                'flex h-[410px] w-[370px] max-w-[calc(100vw-32px)] shrink-0 animate-pulse flex-col gap-4 rounded-2xl p-4',
                CARDS_BLOCK_BACKGROUND,
            )}
        >
            <div className="flex justify-between">
                <div className="h-7 w-20 rounded-full bg-lightBg" />
                <div className="h-7 w-14 rounded-full bg-lightBg" />
            </div>
            <div className="flex gap-4">
                <div className="h-28 w-24 rounded-xl bg-lightBg" />
                <div className="flex flex-1 flex-col gap-3">
                    <div className="h-7 w-3/4 rounded bg-lightBg" />
                    <div className="h-5 w-1/2 rounded bg-lightBg" />
                    <div className="h-14 rounded-lg bg-lightBg" />
                </div>
            </div>
            <div className="h-6 w-32 rounded-full bg-lightBg" />
            <div className="h-[152px] rounded-[10px] bg-lightBg" />
        </div>
    );
}

interface ArrowButtonProps {
    direction: 'left' | 'right';
    hidden: boolean;
    onClick: () => void;
}

function ArrowButton({ direction, hidden, onClick }: ArrowButtonProps) {
    const { t } = useLingui();
    const Icon = direction === 'left' ? ArrowLeftIcon : ArrowRightIcon;

    return (
        <button
            type="button"
            aria-label={direction === 'left' ? t`Scroll packs left` : t`Scroll packs right`}
            className={cn(
                // In the heading row, so the buttons never cover the pack cards.
                'hidden size-8 items-center justify-center rounded-full border border-line bg-primaryBottom text-main transition-opacity hover:text-highlight md:flex',
                hidden ? 'cursor-default opacity-40 hover:text-main' : 'opacity-100',
            )}
            disabled={hidden}
            onClick={onClick}
        >
            <Icon className="h-3 w-auto" />
        </button>
    );
}

export const LiveGachaSection = memo(function LiveGachaSection() {
    const rowRef = useRef<HTMLDivElement>(null);

    const {
        data: packs,
        isLoading,
        isError,
        refetch,
    } = useQuery({
        queryKey: CARDS_QUERY_KEYS.packs(CardPackStage.Active),
        queryFn: () => getCardPacks({ stage: CardPackStage.Active, limit: PACK_LIMIT }),
        select: (data) => sortPacks(data.cardPacks ?? []),
        staleTime: STALE_TIMES.MINUTE_1,
    });

    const arrows = useRowArrows(rowRef, packs?.length ?? 0);

    let body;
    if (isLoading) {
        body = (
            <div className="no-scrollbar flex gap-3 overflow-x-auto" data-testid="live-gacha-loading">
                {Array.from({ length: 3 }, (_, index) => (
                    <PackCardSkeleton key={index} />
                ))}
            </div>
        );
    } else if (isError) {
        body = <CardsErrorState onRetry={() => void refetch()} />;
    } else if (!packs?.length) {
        body = (
            <CardsEmptyState
                title={<Trans>No live gacha right now</Trans>}
                description={<Trans>New packs drop regularly. Check back soon.</Trans>}
            />
        );
    } else {
        body = (
            <div className="relative">
                <div
                    ref={rowRef}
                    className="no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto"
                    onScroll={arrows.measure}
                >
                    {packs.map((pack, index) => (
                        <PackCard key={pack.id ?? pack.slug} pack={pack} eager={index < EAGER_PACKS} />
                    ))}
                </div>
            </div>
        );
    }

    const showArrows = !!packs?.length && !(arrows.start && arrows.end);

    return (
        <section aria-labelledby="cards-live-gacha" className="flex flex-col gap-4">
            <CardsSectionHeading
                id="cards-live-gacha"
                action={
                    showArrows ? (
                        <div className="flex items-center gap-2">
                            <ArrowButton direction="left" hidden={arrows.start} onClick={() => arrows.page(-1)} />
                            <ArrowButton direction="right" hidden={arrows.end} onClick={() => arrows.page(1)} />
                        </div>
                    ) : undefined
                }
            >
                <Trans>Live Gacha</Trans>
            </CardsSectionHeading>
            {body}
        </section>
    );
});
