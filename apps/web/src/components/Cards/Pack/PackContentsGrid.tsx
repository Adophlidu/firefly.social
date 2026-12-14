'use client';

import type { GachaCard } from '@dimensiondev/renaiss/types';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { memo, useMemo } from 'react';

import { BbbvPill } from '#/components/Cards/shared/BbbvPill.js';
import { CardHoverTooltip } from '#/components/Cards/shared/CardHoverTooltip.js';
import { CardImage } from '#/components/Cards/shared/CardImage.js';
import { CardsEmptyState } from '#/components/Cards/shared/CardsEmptyState.js';
import { CardsErrorState } from '#/components/Cards/shared/CardsErrorState.js';
import { Link } from '#/components/Link.js';
import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { STALE_TIMES } from '#/constants/query.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { getCardPackContents } from '#/providers/firefly/cards/getCardPackContents.js';

const PAGE_SIZE = 20;

export interface PackContentsGroup {
    key: string;
    card: GachaCard;
    count: number;
}

/** Folds repeated cards into one cell with a count, keyed by `tokenId`, else by name + PSA cert. */
export function groupPackContents(cards: GachaCard[]): PackContentsGroup[] {
    const groups = new Map<string, PackContentsGroup>();
    cards.forEach((card, index) => {
        const key =
            card.tokenId ?? (card.name || card.psaCert ? `${card.name ?? ''}#${card.psaCert ?? ''}` : `#${index}`);
        const group = groups.get(key);
        if (group) group.count += 1;
        else groups.set(key, { key, card, count: 1 });
    });
    return [...groups.values()];
}

const PackContentsCell = memo(function PackContentsCell({ group }: { group: PackContentsGroup }) {
    const { card, count } = group;
    const name = card.name ?? '';
    const image = (
        <span className="relative block">
            <CardImage
                src={card.frontImageUrl}
                alt={name}
                fit="cover"
                standalone
                sizes="(min-width: 768px) 140px, 45vw"
                className="aspect-[3/4] w-full"
            />
            {count > 1 ? (
                <span className="absolute bottom-2 right-2 flex h-[17px] items-center rounded-full border border-[#22262A] bg-[#14171A] px-1.5 text-xs font-semibold leading-4 text-[#EAEDF0]">
                    x{count}
                </span>
            ) : null}
        </span>
    );

    return (
        <li className="flex flex-col items-center gap-4">
            <CardHoverTooltip card={card}>
                {card.tokenId ? (
                    <Link
                        href={RouteResolver.card(card.tokenId)}
                        aria-label={name}
                        className="block w-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                    >
                        {image}
                    </Link>
                ) : (
                    <span className="block w-full">{image}</span>
                )}
            </CardHoverTooltip>
            <BbbvPill valueInCents={card.buybackBaseValueInUsd} />
        </li>
    );
});

const GRID_CLASS = 'grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4';

function PackContentsSkeleton() {
    return (
        <ul className={GRID_CLASS} aria-hidden>
            {Array.from({ length: 8 }, (_, index) => (
                <li key={index} className="flex flex-col items-center gap-4">
                    <div className="aspect-[3/4] w-full animate-pulse rounded-xl bg-skeleton" />
                    <div className="h-6 w-20 animate-pulse rounded-full bg-skeleton" />
                </li>
            ))}
        </ul>
    );
}

interface PackContentsGridProps {
    slug: string;
    /** Tier `name`; `null` loads every tier. */
    tier: string | null;
    className?: string;
}

export const PackContentsGrid = memo(function PackContentsGrid({ slug, tier, className }: PackContentsGridProps) {
    const { data, isLoading, isPlaceholderData, isError, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } =
        useInfiniteQuery({
            queryKey: CARDS_QUERY_KEYS.packContents(slug, tier ?? undefined),
            initialPageParam: 0,
            queryFn: ({ pageParam }) =>
                getCardPackContents(slug, { tier: tier ?? undefined, limit: PAGE_SIZE, offset: pageParam }),
            getNextPageParam: (lastPage) => {
                const pagination = lastPage.pagination;
                if (!pagination?.hasMore) return undefined;
                return (pagination.offset ?? 0) + (lastPage.cards?.length ?? lastPage.items?.length ?? PAGE_SIZE);
            },
            staleTime: STALE_TIMES.MINUTE_5,
            // Switching tiers keeps the previous grid (dimmed) instead of collapsing to the skeleton: the
            // rip panel on the right is sticky inside the row, and a shorter left column drags it up.
            placeholderData: keepPreviousData,
        });

    const groups = useMemo(
        () => groupPackContents(data?.pages.flatMap((page) => page.cards ?? page.items ?? []) ?? []),
        [data],
    );

    if (isLoading || (isPlaceholderData && !groups.length)) return <PackContentsSkeleton />;
    if (isError && !groups.length) return <CardsErrorState onRetry={() => refetch()} className={className} />;
    if (!groups.length) {
        return (
            <CardsEmptyState
                className={cn('py-10', className)}
                title={<Trans>Pack contents are being synced. Ripping still works.</Trans>}
            />
        );
    }

    return (
        <div
            className={cn(
                'flex flex-col items-center gap-6',
                { 'pointer-events-none opacity-50': isPlaceholderData },
                className,
            )}
            aria-busy={isPlaceholderData}
        >
            <ul className={cn(GRID_CLASS, 'w-full')}>
                {groups.map((group) => (
                    <PackContentsCell key={group.key} group={group} />
                ))}
            </ul>
            {hasNextPage && !isPlaceholderData ? (
                <ClickableButton
                    loading={isFetchingNextPage}
                    loadingSize="sm"
                    className="rounded-full px-4 py-1.5 text-sm font-medium text-main ring-1 ring-line hover:bg-bg focus-visible:ring-2 focus-visible:ring-highlight"
                    onClick={() => fetchNextPage()}
                >
                    <Trans>Show more</Trans>
                </ClickableButton>
            ) : null}
        </div>
    );
});
