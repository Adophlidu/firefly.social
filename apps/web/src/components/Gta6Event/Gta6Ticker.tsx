'use client';

import { Trans, useLingui } from '@lingui/react/macro';
import { useQueries } from '@tanstack/react-query';
import { useReducedMotion } from 'framer-motion';
import { type CSSProperties, memo, useCallback, useMemo } from 'react';

import { GTA6_ACCENTS, GTA6_MARKETS, GTA6_MARKETS_SECTION_ID } from '#/components/Gta6Event/constants.js';
import { formatGta6Percent, gta6MarketQueryOptions } from '#/components/Gta6Event/queries.js';
import { resolveTopOutcomes } from '#/helpers/prediction/resolveTopOutcomes.js';

/**
 * A car-radio style strip under the hero that scrolls each featured market's current
 * front-runner. It reads the same queries as the cards, so it adds no requests.
 * Clicking it scrolls down to the featured markets.
 */
export const Gta6Ticker = memo(function Gta6Ticker() {
    const { t } = useLingui();
    const reducedMotion = useReducedMotion();
    const results = useQueries({ queries: GTA6_MARKETS.map((market) => gta6MarketQueryOptions(market.slug)) });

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
            <span className="font-gta6Outfit font-semibold text-white">{item.leader.label}</span>
            <span
                className="font-gta6Outfit font-bold tabular-nums text-[color:var(--gta6-accent)]"
                style={{ '--gta6-accent': item.color } as CSSProperties}
            >
                {formatGta6Percent(item.leader.percent)}
            </span>
        </span>
    ));

    return (
        <button
            type="button"
            aria-label={t`View the featured prediction markets`}
            className="gta6-rise-in gta6-ticker flex h-10 w-full items-center gap-3 overflow-hidden rounded-full border border-[#3f3266] bg-[rgba(29,22,54,0.8)] pl-1.5 pr-4 text-left backdrop-blur-sm"
            onClick={scrollToMarkets}
        >
            <span className="flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-[#3d0f28] px-3 font-gta6Outfit text-[11px] font-bold uppercase leading-4 tracking-[1px] text-[#ff2a85]">
                <span className="gta6-live-dot relative size-1.5 rounded-full bg-current" />
                <Trans>Live odds</Trans>
            </span>
            <span className="gta6-ticker-mask relative block min-w-0 flex-1 overflow-hidden">
                {items.length ? (
                    <span className="gta6-ticker-track flex w-max whitespace-nowrap text-[13px] font-medium leading-5">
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
