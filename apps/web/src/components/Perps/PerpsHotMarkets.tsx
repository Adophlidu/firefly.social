'use client';

import { FireIcon } from '@dimensiondev/icons/FireIcon';
import { formatPerpsFunding, formatPerpsPercent } from '@dimensiondev/perps-core/utils';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import {
    toDisplayPerpsMarketName,
    toPerpsCoinDisplayName,
    toRawPerpsMarketName,
} from '#/components/Perps/marketSelection.js';
import { formatPerpsMarketUsd } from '#/components/Perps/perpsNumberPresentation.js';
import styles from '#/components/Perps/PerpsResponsive.module.css';
import type { PerpsHotMarket } from '#/helpers/perps/selectPerpsHotMarkets.js';

interface LiveMarket {
    coin: string;
    priceChangeRatio?: number;
    fundingRate?: string;
    volume?: string;
}

interface Props {
    hotMarkets: PerpsHotMarket[] | undefined;
    /** The page's live market list; the strip reads each hot market's current numbers from it. */
    markets: LiveMarket[];
    selectedCoin: string;
    isLoading: boolean;
    onSelect: (coin: string) => void;
}

const SKELETON_KEYS = ['h0', 'h1', 'h2', 'h3', 'h4'] as const;

function resolveTag(hotMarket: PerpsHotMarket, market: LiveMarket | undefined) {
    switch (hotMarket.reason) {
        case 'trades': {
            const surge = (hotMarket.surge ?? 0).toFixed(1);
            return {
                label: t`${surge}× trades`,
                title: t`Trades in the last hour compared with the hourly average of the past day`,
            };
        }
        case 'funding':
            return market?.fundingRate
                ? { label: t`Funding ${formatPerpsFunding(market.fundingRate)}`, title: t`Hourly funding rate` }
                : undefined;
        case 'volume':
            return market?.volume
                ? { label: t`Vol ${formatPerpsMarketUsd(market.volume).display}`, title: t`24h volume` }
                : undefined;
        case 'move':
            // The 24h change every chip already shows is the reason.
            return undefined;
    }
}

// Slow enough to read a chip as it passes; the loop gets longer with the list, not faster.
const MARQUEE_PIXELS_PER_SECOND = 40;

interface ChipProps {
    hotMarket: PerpsHotMarket;
    market: LiveMarket | undefined;
    selected: boolean;
    /** The second copy that makes the loop seamless: clickable, but skipped by keyboard and screen readers. */
    duplicate?: boolean;
    onSelect: (coin: string) => void;
}

const HotMarketChip = memo(function HotMarketChip({ hotMarket, market, selected, duplicate, onSelect }: ChipProps) {
    const change = market?.priceChangeRatio;
    const tag = resolveTag(hotMarket, market);
    const name = toPerpsCoinDisplayName(hotMarket.coin);
    return (
        <button
            type="button"
            tabIndex={duplicate ? -1 : undefined}
            aria-current={selected ? 'true' : undefined}
            className={cn(
                styles.hotMarketChip,
                'flex shrink-0 items-center gap-1.5 rounded-md px-2 text-xs leading-4 hover:bg-lightBg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-highlight',
                { 'bg-lightBg': selected },
            )}
            onClick={() => onSelect(toDisplayPerpsMarketName(hotMarket.coin))}
        >
            <PerpsCoinIcon aria-hidden coin={hotMarket.coin} name={name} size={16} />
            <span className="font-semibold text-main">{name}</span>
            {change === undefined ? null : (
                <span className={cn('tabular-nums', change >= 0 ? 'text-success' : 'text-fail')}>
                    {formatPerpsPercent(change, { signed: true })}
                </span>
            )}
            {tag ? (
                <span className="text-second" title={tag.title}>
                    {tag.label}
                </span>
            ) : null}
        </button>
    );
});

/**
 * One row of markets that are unusually active right now. Which markets and why comes
 * from `api/perps/hot-markets`; the numbers on each chip are the page's live ones.
 *
 * When the chips do not fit, the row scrolls by itself and stops under the pointer or
 * keyboard focus. Touch screens and reduced-motion users get a row to swipe instead
 * (see `.hotMarkets*` in the stylesheet).
 */
export const PerpsHotMarkets = memo(function PerpsHotMarkets({
    hotMarkets,
    markets,
    selectedCoin,
    isLoading,
    onSelect,
}: Props) {
    const viewportRef = useRef<HTMLDivElement>(null);
    const groupRef = useRef<HTMLDivElement>(null);
    // Width of one copy of the chips while it is wider than the row, else 0 (nothing to scroll).
    const [loopWidth, setLoopWidth] = useState(0);
    const hasMarkets = Boolean(hotMarkets?.length);

    useEffect(() => {
        const viewport = viewportRef.current;
        const group = groupRef.current;
        if (!viewport || !group) return;
        const measure = () => {
            const width = group.getBoundingClientRect().width;
            setLoopWidth(width > viewport.clientWidth ? Math.round(width) : 0);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(viewport);
        observer.observe(group);
        return () => observer.disconnect();
    }, [hasMarkets]);

    // A failed or empty list gives the row back to the chart instead of showing an empty bar.
    if (!isLoading && !hasMarkets) return null;

    const renderChips = (duplicate: boolean) =>
        hotMarkets?.map((hotMarket) => (
            <HotMarketChip
                key={hotMarket.coin}
                hotMarket={hotMarket}
                market={markets.find((item) => item.coin === toDisplayPerpsMarketName(hotMarket.coin))}
                selected={toRawPerpsMarketName(selectedCoin) === hotMarket.coin}
                duplicate={duplicate}
                onSelect={onSelect}
            />
        ));

    return (
        <div
            role="group"
            aria-label={t`Hot markets`}
            className={cn(styles.hotMarkets, 'flex shrink-0 items-center border-b border-line pl-3')}
        >
            <span className="mr-2 flex shrink-0 items-center gap-1 text-xs font-semibold leading-4 text-second">
                <FireIcon variant="filled" className="size-3.5 text-warn" />
                <Trans>Hot</Trans>
            </span>
            {isLoading ? (
                <div className="flex min-w-0 flex-1 gap-1 overflow-hidden">
                    {SKELETON_KEYS.map((key) => (
                        <Skeleton key={key} className="h-5 w-28 shrink-0 rounded-md" />
                    ))}
                </div>
            ) : (
                <div
                    ref={viewportRef}
                    className={cn(styles.hotMarketsViewport, 'no-scrollbar', {
                        [styles.hotMarketsScrolling]: loopWidth > 0,
                    })}
                >
                    <div
                        className={styles.hotMarketsTrack}
                        style={
                            loopWidth > 0
                                ? { animationDuration: `${loopWidth / MARQUEE_PIXELS_PER_SECOND}s` }
                                : undefined
                        }
                    >
                        <div ref={groupRef} className={styles.hotMarketsGroup}>
                            {renderChips(false)}
                        </div>
                        {loopWidth > 0 ? (
                            <div aria-hidden className={cn(styles.hotMarketsGroup, styles.hotMarketsDuplicate)}>
                                {renderChips(true)}
                            </div>
                        ) : null}
                    </div>
                </div>
            )}
        </div>
    );
});
