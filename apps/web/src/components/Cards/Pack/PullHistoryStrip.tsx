'use client';

import { normalizeTier } from '@dimensiondev/renaiss/normalizeTier';
import type { PullHistoryItem } from '@dimensiondev/renaiss/types';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { capitalize } from 'lodash-es';
import { type CSSProperties, memo, useEffect, useRef, useState } from 'react';

import { getTierTextColor } from '#/components/Cards/Pack/getTierTextColor.js';
import { BbbvPill } from '#/components/Cards/shared/BbbvPill.js';
import { CardHoverTooltip } from '#/components/Cards/shared/CardHoverTooltip.js';
import { CardImage } from '#/components/Cards/shared/CardImage.js';
import { Link } from '#/components/Link.js';
import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { STALE_TIMES } from '#/constants/query.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { getCardPackPullHistory } from '#/providers/firefly/cards/getCardPackPullHistory.js';

/** One page is the whole loop: a marquee has no end to load more at. */
const PULL_LIMIT = 30;
/** Marquee speed, in pixels per second. */
const MARQUEE_SPEED = 40;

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

const PullHistoryCell = memo(function PullHistoryCell({ pull, hidden }: { pull: PullHistoryItem; hidden?: boolean }) {
    // Spacing is padding, not the row's gap, so two copies end to end loop at exactly half the track.
    const link = (
        <Link
            href={RouteResolver.card(pull.tokenId)}
            aria-label={pull.name}
            tabIndex={hidden ? -1 : undefined}
            className="flex h-11 items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-highlight"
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
    );
    return (
        <li aria-hidden={hidden || undefined} className="shrink-0 pr-7">
            {hidden ? link : <CardHoverTooltip card={pull}>{link}</CardHoverTooltip>}
        </li>
    );
});

function PullHistorySkeleton() {
    return (
        <div className="flex gap-7">
            {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="flex h-11 shrink-0 items-center gap-2" aria-hidden>
                    <div className="h-[37px] w-[22px] animate-pulse rounded bg-skeleton" />
                    <div className="flex flex-col gap-1">
                        <div className="h-3 w-10 animate-pulse rounded bg-skeleton" />
                        <div className="h-4 w-16 animate-pulse rounded-full bg-skeleton" />
                    </div>
                </div>
            ))}
        </div>
    );
}

function usePrefersReducedMotion() {
    const [reduced, setReduced] = useState(false);
    useEffect(() => {
        const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        if (!query) return;
        const update = () => setReduced(query.matches);
        update();
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);
    return reduced;
}

/**
 * Pulls drift past as a marquee once they overflow the row. It stops under the pointer and while a pull has focus;
 * with reduced motion, or when every pull fits, it stays a still row that scrolls by hand.
 */
export const PullHistoryStrip = memo(function PullHistoryStrip({ slug, className }: PullHistoryStripProps) {
    const { t } = useLingui();
    const { data, isLoading, isError } = useQuery({
        queryKey: [...CARDS_QUERY_KEYS.pullHistory(slug), 'strip', PULL_LIMIT],
        queryFn: () => getCardPackPullHistory(slug, { limit: PULL_LIMIT }),
        staleTime: STALE_TIMES.MINUTE_1,
    });
    const pulls = data?.pulls ?? [];

    const viewportRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    // Width of one copy of the pulls, and whether it is wider than the row.
    const [listWidth, setListWidth] = useState(0);
    const [overflows, setOverflows] = useState(false);
    const reducedMotion = usePrefersReducedMotion();

    useEffect(() => {
        const viewport = viewportRef.current;
        const list = listRef.current;
        if (!viewport || !list) return;
        const measure = () => {
            setListWidth(list.scrollWidth);
            setOverflows(list.scrollWidth > viewport.clientWidth);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(viewport);
        observer.observe(list);
        return () => observer.disconnect();
    }, [pulls.length]);

    const animate = overflows && !reducedMotion;

    return (
        <section className={cn('flex items-center gap-3', className)} aria-label={t`Pull history`}>
            <div className="flex shrink-0 items-center gap-1">
                <h2 className="whitespace-nowrap text-xs font-medium leading-[15px] text-third">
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
            <div
                ref={viewportRef}
                className={cn(
                    'no-scrollbar min-w-0 flex-1',
                    animate
                        ? 'overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_4%,#000_96%,transparent)]'
                        : 'overflow-x-auto',
                )}
            >
                {isLoading ? (
                    <PullHistorySkeleton />
                ) : pulls.length ? (
                    <div
                        className={cn('flex w-max', {
                            'animate-cards-marquee focus-within:[animation-play-state:paused] hover:[animation-play-state:paused]':
                                animate,
                        })}
                        style={
                            animate
                                ? ({
                                      '--cards-marquee-duration': `${listWidth / MARQUEE_SPEED}s`,
                                  } as CSSProperties)
                                : undefined
                        }
                    >
                        <ul ref={listRef} className="flex shrink-0">
                            {pulls.map((pull, index) => (
                                <PullHistoryCell key={`${pull.tokenId}-${index}`} pull={pull} />
                            ))}
                        </ul>
                        {/* A second copy makes the loop seamless. */}
                        {animate ? (
                            <ul aria-hidden className="flex shrink-0">
                                {pulls.map((pull, index) => (
                                    <PullHistoryCell key={`${pull.tokenId}-${index}`} pull={pull} hidden />
                                ))}
                            </ul>
                        ) : null}
                    </div>
                ) : (
                    <p className="flex h-11 items-center text-xs text-third">
                        {isError ? <Trans>Failed to load pull history.</Trans> : <Trans>No pulls yet</Trans>}
                    </p>
                )}
            </div>
        </section>
    );
});
