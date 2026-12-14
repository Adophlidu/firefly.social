'use client';

import { normalizeTier } from '@dimensiondev/renaiss/normalizeTier';
import type { PullHistoryItem } from '@dimensiondev/renaiss/types';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { useInfiniteQuery } from '@tanstack/react-query';
import { capitalize } from 'lodash-es';
import { memo, type UIEvent, useCallback, useEffect, useMemo, useRef } from 'react';

import { getTierTextColor } from '#/components/Cards/Pack/getTierTextColor.js';
import { BbbvPill } from '#/components/Cards/shared/BbbvPill.js';
import { CardHoverTooltip } from '#/components/Cards/shared/CardHoverTooltip.js';
import { CardImage } from '#/components/Cards/shared/CardImage.js';
import { Link } from '#/components/Link.js';
import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { STALE_TIMES } from '#/constants/query.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { getCardPackPullHistory } from '#/providers/firefly/cards/getCardPackPullHistory.js';

const PAGE_SIZE = 20;
/** Start loading the next page this many pixels before the end of the row. */
const LOAD_MORE_THRESHOLD = 120;
/** While the row does not overflow, keep loading pages up to this many so wide screens are not left short. */
const MAX_AUTO_FILL_PAGES = 5;

interface PullHistoryStripProps {
    slug: string;
    className?: string;
}

/** Plain `Tier C` text in the tier color, as in the design (no dot, no chip). */
function PullHistoryTier({ tier }: { tier: string | null | undefined }) {
    const name = normalizeTier(tier);
    if (!name) return null;
    return (
        <span
            className="whitespace-nowrap text-[10px] font-semibold leading-3"
            style={{ color: getTierTextColor(name) }}
        >
            {name.length === 1 ? <Trans>Tier {name}</Trans> : capitalize(name)}
        </span>
    );
}

const PullHistoryCell = memo(function PullHistoryCell({ pull }: { pull: PullHistoryItem }) {
    return (
        <CardHoverTooltip card={pull}>
            <Link
                href={RouteResolver.card(pull.tokenId)}
                aria-label={pull.name}
                className="flex h-11 shrink-0 items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-highlight"
            >
                <CardImage
                    src={pull.frontImageUrl}
                    alt={pull.name}
                    fit="cover"
                    standalone
                    sizes="22px"
                    className="h-[37px] w-[22px]"
                />
                <span className="flex flex-col items-start gap-1">
                    <PullHistoryTier tier={pull.tier} />
                    {/* The design's compact pull-history pill: 10px text, 16px tall. */}
                    <BbbvPill
                        valueInCents={pull.buybackBaseValueInUsd}
                        size="sm"
                        className="px-1.5 py-0.5 text-[10px] leading-3"
                    />
                </span>
            </Link>
        </CardHoverTooltip>
    );
});

function PullHistorySkeleton() {
    return (
        <>
            {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="flex h-11 shrink-0 items-center gap-2" aria-hidden>
                    <div className="h-[37px] w-[22px] animate-pulse rounded bg-skeleton" />
                    <div className="flex flex-col gap-1">
                        <div className="h-3 w-10 animate-pulse rounded bg-skeleton" />
                        <div className="h-4 w-16 animate-pulse rounded-full bg-skeleton" />
                    </div>
                </div>
            ))}
        </>
    );
}

export const PullHistoryStrip = memo(function PullHistoryStrip({ slug, className }: PullHistoryStripProps) {
    const { t } = useLingui();
    const { data, isLoading, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useInfiniteQuery({
        queryKey: CARDS_QUERY_KEYS.pullHistory(slug),
        initialPageParam: 0,
        queryFn: ({ pageParam }) => getCardPackPullHistory(slug, { limit: PAGE_SIZE, offset: pageParam }),
        getNextPageParam: (lastPage) =>
            lastPage.pagination?.hasMore
                ? (lastPage.pagination.offset ?? 0) + (lastPage.pulls?.length ?? PAGE_SIZE)
                : undefined,
        staleTime: STALE_TIMES.MINUTE_1,
    });

    const pulls = useMemo(() => data?.pages.flatMap((page) => page.pulls ?? []) ?? [], [data]);
    const pageCount = data?.pages.length ?? 0;
    const rowRef = useRef<HTMLDivElement>(null);

    // Scrolling never fires when the first pages fit the row; re-measure after each page settles.
    useEffect(() => {
        const node = rowRef.current;
        if (!node || !hasNextPage || isFetchingNextPage || pageCount === 0 || pageCount >= MAX_AUTO_FILL_PAGES) return;
        if (node.scrollWidth <= node.clientWidth) fetchNextPage();
    }, [pageCount, hasNextPage, isFetchingNextPage, fetchNextPage]);

    const onScroll = useCallback(
        (event: UIEvent<HTMLDivElement>) => {
            const node = event.currentTarget;
            if (!hasNextPage || isFetchingNextPage) return;
            if (node.scrollLeft + node.clientWidth >= node.scrollWidth - LOAD_MORE_THRESHOLD) fetchNextPage();
        },
        [hasNextPage, isFetchingNextPage, fetchNextPage],
    );

    return (
        <section className={cn('flex items-center gap-3', className)} aria-label={t`Pull history`}>
            <div className="flex w-16 shrink-0 items-center gap-1">
                <h2 className="text-xs font-medium leading-[15px] text-third">
                    <Trans>Pull history</Trans>
                </h2>
                <Tooltip
                    placement="bottom"
                    trigger="mouseenter focus"
                    content={
                        <span className="flex max-w-[236px] flex-col py-1">
                            <span className="font-semibold">
                                <Trans>Pull History</Trans>
                            </span>
                            <span className="leading-4">
                                <Trans>Pulls appear here after their buyback offer period has expired.</Trans>
                            </span>
                        </span>
                    }
                >
                    <button
                        type="button"
                        aria-label={t`About pull history`}
                        className="shrink-0 rounded-full text-third outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                    >
                        <svg width={14} height={14} viewBox="0 0 14 14" fill="none" aria-hidden>
                            <circle cx={7} cy={7} r={5.9} stroke="currentColor" strokeWidth={1.2} />
                            <path d="M7 6.2v3.3" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" />
                            <circle cx={7} cy={4.4} r={0.75} fill="currentColor" />
                        </svg>
                    </button>
                </Tooltip>
            </div>
            <div ref={rowRef} className="no-scrollbar flex min-w-0 flex-1 gap-7 overflow-x-auto" onScroll={onScroll}>
                {isLoading ? (
                    <PullHistorySkeleton />
                ) : pulls.length ? (
                    <>
                        {pulls.map((pull, index) => (
                            <PullHistoryCell key={`${pull.tokenId}-${index}`} pull={pull} />
                        ))}
                        {isFetchingNextPage ? (
                            <div className="h-11 w-8 shrink-0 animate-pulse rounded-lg bg-skeleton" aria-hidden />
                        ) : null}
                    </>
                ) : (
                    <p className="flex h-11 items-center text-xs text-third">
                        {isError ? <Trans>Failed to load pull history.</Trans> : <Trans>No pulls yet</Trans>}
                    </p>
                )}
            </div>
        </section>
    );
});
