'use client';

import { useQueries } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type CSSProperties, memo, useCallback, useMemo } from 'react';

import { GTA6_ACCENTS, GTA6_MARKETS, GTA6_MARKETS_SECTION_ID } from '#/app/gta6/constants.js';
import { formatPercent } from '#/app/gta6/helpers/formatPercent.js';
import { resolveTopOutcomes } from '#/app/gta6/helpers/resolveTopOutcomes.js';
import { useReducedMotion } from '#/app/gta6/hooks.js';
import { marketQueryOptions } from '#/app/gta6/queries.js';

/**
 * A car-radio style strip under the hero that scrolls each featured market's current
 * front-runner. It reads the same queries as the cards, so it adds no requests.
 * Clicking it scrolls down to the featured markets.
 */
export const Ticker = memo(function Ticker() {
    const t = useTranslations('ticker');
    const reducedMotion = useReducedMotion();
    const results = useQueries({ queries: GTA6_MARKETS.map((market) => marketQueryOptions(market.slug)) });

    const items = useMemo(
        () =>
            GTA6_MARKETS.flatMap((market, index) => {
                const event = results[index]?.data;
                const leader = event ? resolveTopOutcomes(event, 1)[0] : undefined;
                if (!event || !leader) return [];
                return [{ slug: market.slug, title: event.title, leader, color: GTA6_ACCENTS[market.accent].color }];
            }),
        [results],
    );

    const scrollToMarkets = useCallback(() => {
        document
            .getElementById(GTA6_MARKETS_SECTION_ID)
            ?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }, [reducedMotion]);

    const row = items.map((item) => (
        <span key={item.slug} className="flex shrink-0 items-center gap-2 pr-8">
            <span className="text-[#94a3b8]">✦</span>
            <span className="text-[#e2e8f0]">{item.title}</span>
            <span className="font-outfit font-semibold text-white">{item.leader.label}</span>
            <span
                className="font-outfit font-bold text-[color:var(--gta6-accent)] tabular-nums"
                style={{ '--gta6-accent': item.color } as CSSProperties}
            >
                {formatPercent(item.leader.percent)}
            </span>
        </span>
    ));

    return (
        <button
            type="button"
            aria-label={t('viewMarkets')}
            className="gta6-rise-in gta6-ticker flex h-10 w-full items-center gap-3 overflow-hidden rounded-full border border-[#3f3266] bg-[rgba(29,22,54,0.8)] pr-4 pl-1.5 text-left backdrop-blur-xs"
            onClick={scrollToMarkets}
        >
            <span className="font-outfit flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-[#3d0f28] px-3 text-[11px] leading-4 font-bold tracking-[1px] text-[#ff2a85] uppercase">
                <span className="gta6-live-dot relative size-1.5 rounded-full bg-current" />
                {t('liveOdds')}
            </span>
            <span className="gta6-ticker-mask relative block min-w-0 flex-1 overflow-hidden">
                {items.length ? (
                    <span className="gta6-ticker-track flex w-max text-[13px] leading-5 font-medium whitespace-nowrap">
                        <span className="flex">{row}</span>
                        <span aria-hidden className="flex">
                            {row}
                        </span>
                    </span>
                ) : (
                    <span className="gta6-skeleton block h-3 w-1/2 rounded-full bg-[#3f3266]" />
                )}
            </span>
        </button>
    );
});
