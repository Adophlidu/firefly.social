'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { PredictionPlatform } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { first } from 'lodash-es';
import { memo, type ReactNode, useMemo } from 'react';

import { Link } from '#/components/Link.js';
import { BUTTON_COLORS } from '#/components/Prediction/PredictionActivityRate.js';
import { PredictionBookmarkButton } from '#/components/Prediction/PredictionBookmarkButton.js';
import { PredictionEventImage } from '#/components/Prediction/PredictionEventImage.js';
import { PredictionMarketMeta } from '#/components/Prediction/PredictionMarketMeta.js';
import { SportBetItem } from '#/components/Prediction/Sport/SportBetItem.js';
import { SSR_POLYMARKET_LIST_MARKETS_LIMIT } from '#/constants/ssr.js';
import { bedStead } from '#/fonts/bedStead/index.js';
import { openPredictionPage } from '#/helpers/openPredictionPage.js';
import { formatOutcomePriceCents } from '#/helpers/prediction/predictionMarketDisplay.js';
import {
    selectPolymarketListMarketsForDisplay,
    sortMarkets,
} from '#/helpers/prediction/selectPolymarketListMarketsForDisplay.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import type { BetsEventDataForUI, BetsMarketDataForUI } from '#/types/prediction.js';

const formatWinRate = (percentage: number): string => {
    if (percentage < 1) return '<1%';
    return `${Math.ceil(percentage)}%`;
};

const getMarketData = (market: BetsMarketDataForUI) => {
    const outcomes = market.outcomes.map((outcome) => outcome.label);
    const prices = market.outcomes.map((outcome) => outcome.price ?? '0');
    const firstPrice = prices[0];
    const secondPrice = prices[1];
    const firstPercentage = firstPrice ? Number.parseFloat(firstPrice) * 100 : 0;
    const secondPercentage = secondPrice ? Number.parseFloat(secondPrice) * 100 : 0;

    const isMarketResolved = market.isResolved;

    let winningOutcome: string | null = null;
    let winningPercentage = 0;
    let isFirstOutcomeWinner = false;

    if (isMarketResolved) {
        const firstPriceNum = firstPrice ? Number.parseFloat(firstPrice) : 0;
        const secondPriceNum = secondPrice ? Number.parseFloat(secondPrice) : 0;

        if (firstPriceNum >= secondPriceNum) {
            winningOutcome = outcomes[0];
            winningPercentage = firstPercentage;
            isFirstOutcomeWinner = true;
        } else {
            winningOutcome = outcomes[1];
            winningPercentage = secondPercentage;
            isFirstOutcomeWinner = false;
        }
    }

    return {
        outcomes,
        prices,
        firstPercentage,
        secondPercentage,
        winningOutcome,
        winningPercentage,
        isFirstOutcomeWinner,
        isMarketResolved,
    };
};

interface BetItemProps {
    event: BetsEventDataForUI;
    platform: PredictionPlatform;
    className?: string;
    openLinkInNewTab?: boolean;
    onLinkClick?: () => void;
    prefetch?: boolean;
    hideBookmark?: boolean;
}

interface PredictionOutcomeButtonProps {
    className: string;
    slug?: string;
    outcome: number;
    children: ReactNode;
}

function PredictionOutcomeButton({ className, slug, outcome, children }: PredictionOutcomeButtonProps) {
    const [{ loading }, handleOpenPredictionPage] = useAsyncFn(async () => {
        if (!slug) return;
        await openPredictionPage(slug, { outcome });
    }, [slug, outcome]);

    return (
        <ClickableButton
            className={className}
            data-prevent-progress
            type="button"
            loading={loading}
            onClick={() => {
                if (!slug || loading) return;
                handleOpenPredictionPage();
            }}
        >
            {children}
        </ClickableButton>
    );
}

const MIN_RATIO_FOR_BACKGROUND = 5; // 5%

export const BetItem = memo(function BetItem({
    event,
    className,
    platform,
    openLinkInNewTab = true,
    onLinkClick,
    prefetch,
    hideBookmark = false,
}: BetItemProps) {
    const endTime = event.endTime;
    const eventSlug = event.slug || event.id;
    const eventClosed = !!event.closed || event.status === 'ended';
    const eventArchived = !!event.archived;

    const sortedMarkets = useMemo(() => {
        if (!event.markets || event.markets.length === 0) return EMPTY_LIST;
        return sortMarkets(event.markets, event.sortBy);
    }, [event.markets, event.sortBy]);

    const primaryMarket = first(sortedMarkets);

    const primaryOutcomes = useMemo(
        () => primaryMarket?.outcomes.map((outcome) => outcome.label) || [],
        [primaryMarket],
    );
    const primaryPrices = useMemo(
        () => primaryMarket?.outcomes.map((outcome) => outcome.price || '0') || [],
        [primaryMarket],
    );

    const [firstOutcome, secondOutcome] = primaryOutcomes;
    const [firstPrice, secondPrice] = primaryPrices;

    const isMultiMarket = event.markets.length > 1;

    const isResolved = useMemo(() => {
        if (isMultiMarket) {
            return event.markets?.some((market) => market.isResolved) ?? false;
        }
        return primaryMarket?.isResolved ?? false;
    }, [isMultiMarket, event.markets, primaryMarket]);

    const resolvedOutcome = useMemo(() => {
        if (!isResolved || isMultiMarket || !primaryMarket) return null;
        const firstPriceNum = primaryPrices[0] ? Number.parseFloat(primaryPrices[0]) : 0;
        const secondPriceNum = primaryPrices[1] ? Number.parseFloat(primaryPrices[1]) : 0;
        if (firstPriceNum >= secondPriceNum) return { outcome: primaryOutcomes[0], isFirst: true };
        return { outcome: primaryOutcomes[1], isFirst: false };
    }, [isResolved, isMultiMarket, primaryMarket, primaryPrices, primaryOutcomes]);

    // Multi-market events have no single end time; closed and archived events have ended.
    const showEndTime = !isResolved && !isMultiMarket && !eventClosed && !eventArchived;

    // Shared with the SSR compaction helper so the server-rendered markets match what hydrates here.
    const displayedMarkets = useMemo(
        () => selectPolymarketListMarketsForDisplay(event.markets, event.sortBy, SSR_POLYMARKET_LIST_MARKETS_LIMIT),
        [event.markets, event.sortBy],
    );
    const series = event.series ? first(event.series) : undefined;

    if (event.sportData) {
        return (
            <SportBetItem
                event={event}
                platform={platform}
                className={className}
                openLinkInNewTab={openLinkInNewTab}
                onLinkClick={onLinkClick}
                prefetch={prefetch}
                hideBookmark={hideBookmark}
            />
        );
    }

    return (
        <div className="relative">
            <Link
                className={cn(
                    'flex flex-col gap-3 rounded-2xl border border-line bg-primaryBottom p-4 hover:bg-bg',
                    className,
                )}
                href={RouteResolver.betsEventDetail(platform, eventSlug, { multiple: isMultiMarket })}
                prefetch={prefetch}
                target={openLinkInNewTab ? '_blank' : '_self'}
                onClick={onLinkClick}
            >
                <div className="flex items-center gap-2">
                    <PredictionEventImage
                        platform={platform}
                        src={event.image || event.icon || ''}
                        alt={event.title}
                        className="shrink-0"
                        width={40}
                        height={40}
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <h3 className="line-clamp-1 text-left text-base font-semibold leading-5 text-lightMain">
                            {event.title}
                        </h3>
                        <PredictionMarketMeta
                            endTime={showEndTime ? endTime : undefined}
                            startDate={event.startDate}
                            recurrence={series?.recurrence}
                            ended={resolvedOutcome}
                        />
                    </div>
                </div>

                <div className="flex flex-col gap-2">
                    {isMultiMarket ? (
                        <div className="flex flex-col gap-2">
                            {displayedMarkets.map((market) => {
                                const {
                                    outcomes,
                                    firstPercentage,
                                    winningOutcome,
                                    winningPercentage,
                                    isFirstOutcomeWinner,
                                    isMarketResolved,
                                } = getMarketData(market);

                                const firstOutcome = outcomes[0] || 'Yes';
                                const secondOutcome = outcomes[1] || 'No';
                                const ratio = isMarketResolved ? winningPercentage : firstPercentage;
                                const ratioForBg = Math.ceil(ratio);

                                return (
                                    <div
                                        key={market.id}
                                        className="flex flex-col items-center gap-3 sm:gap-4 md:flex-row"
                                    >
                                        <div
                                            className="flex h-5 w-full min-w-0 flex-1 items-center gap-3 rounded-full px-2 md:w-auto"
                                            style={{
                                                background:
                                                    ratioForBg >= MIN_RATIO_FOR_BACKGROUND
                                                        ? `linear-gradient(90deg, var(--polymarket-yes-background, #DCF1D9) 0%, var(--polymarket-yes-background-end, rgba(220, 241, 217, 0)) ${ratioForBg}%)`
                                                        : undefined,
                                            }}
                                        >
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-left text-sm leading-5 text-lightMain">
                                                    {market.groupItemTitle || market.question || market.title}
                                                </p>
                                            </div>
                                            <div className="flex shrink-0 flex-col text-right">
                                                <p className="text-sm font-semibold leading-5 text-lightMain">
                                                    {formatWinRate(ratio)}
                                                </p>
                                            </div>
                                        </div>
                                        {isMarketResolved && winningOutcome ? (
                                            <div className="flex w-full min-w-6 shrink-0 md:w-auto">
                                                <span
                                                    className={cn(
                                                        bedStead.className,
                                                        'text-sm font-semibold leading-5',
                                                        {
                                                            'text-success': isFirstOutcomeWinner,
                                                            'text-danger': !isFirstOutcomeWinner,
                                                        },
                                                    )}
                                                >
                                                    {winningOutcome}
                                                </span>
                                            </div>
                                        ) : platform !== PredictionPlatform.Opinion ? (
                                            <div className="flex w-full min-w-0 shrink-0 gap-2 md:w-auto">
                                                <PredictionOutcomeButton
                                                    className={cn(
                                                        'min-w-0 flex-1 overflow-hidden rounded-lg px-3 py-1.5 text-sm font-bold leading-6 sm:w-[100px] md:w-[120px]',
                                                        BUTTON_COLORS.success.bg,
                                                        BUTTON_COLORS.success.text,
                                                    )}
                                                    slug={market.slug}
                                                    outcome={0}
                                                >
                                                    <span className="block truncate">{firstOutcome}</span>
                                                </PredictionOutcomeButton>
                                                {secondOutcome ? (
                                                    <PredictionOutcomeButton
                                                        className={cn(
                                                            'min-w-0 flex-1 overflow-hidden rounded-lg px-3 py-1.5 text-sm font-bold leading-6 sm:w-[100px] md:w-[120px]',
                                                            BUTTON_COLORS.danger.bg,
                                                            BUTTON_COLORS.danger.text,
                                                        )}
                                                        slug={market.slug}
                                                        outcome={1}
                                                    >
                                                        <span className="block truncate">{secondOutcome}</span>
                                                    </PredictionOutcomeButton>
                                                ) : null}
                                            </div>
                                        ) : null}
                                    </div>
                                );
                            })}
                        </div>
                    ) : !resolvedOutcome && platform !== PredictionPlatform.Opinion ? (
                        // A settled single market shows its result under the title, so only an
                        // open one gets the buy buttons.
                        <div className="flex min-w-0 gap-2">
                            {firstOutcome ? (
                                <PredictionOutcomeButton
                                    className={cn(
                                        'min-w-0 flex-1 overflow-hidden rounded-lg px-4 py-1.5 text-sm font-bold leading-6',
                                        BUTTON_COLORS.success.bg,
                                        BUTTON_COLORS.success.text,
                                    )}
                                    slug={primaryMarket?.slug}
                                    outcome={0}
                                >
                                    <span className="block truncate">
                                        {firstOutcome} {formatOutcomePriceCents(firstPrice)}
                                    </span>
                                </PredictionOutcomeButton>
                            ) : null}
                            {secondOutcome ? (
                                <PredictionOutcomeButton
                                    className={cn(
                                        'min-w-0 flex-1 overflow-hidden rounded-lg px-4 py-1.5 text-sm font-bold leading-6',
                                        BUTTON_COLORS.danger.bg,
                                        BUTTON_COLORS.danger.text,
                                    )}
                                    slug={primaryMarket?.slug}
                                    outcome={1}
                                >
                                    <span className="block truncate">
                                        {secondOutcome} {formatOutcomePriceCents(secondPrice)}
                                    </span>
                                </PredictionOutcomeButton>
                            ) : null}
                        </div>
                    ) : null}
                </div>
            </Link>
            {platform === PredictionPlatform.Polymarket && !hideBookmark ? (
                <div className="pointer-events-auto absolute right-4 top-4 z-10">
                    <PredictionBookmarkButton
                        eventId={event.id}
                        eventSlug={eventSlug}
                        bookmarked={event.has_bookmarked}
                    />
                </div>
            ) : null}
        </div>
    );
});
