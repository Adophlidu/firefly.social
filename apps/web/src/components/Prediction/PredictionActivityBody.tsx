'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { cn } from '@dimensiondev/utils/cn';
import { compact } from 'lodash-es';
import { type CSSProperties, memo, type ReactNode } from 'react';

import { PredictionActivityRate } from '#/components/Prediction/PredictionActivityRate.js';
import { PredictionActivityTxType } from '#/components/Prediction/PredictionActivityTxType.js';
import { PredictionEventImage } from '#/components/Prediction/PredictionEventImage.js';
import { type PredictionEndedOutcome, PredictionMarketMeta } from '#/components/Prediction/PredictionMarketMeta.js';
import { SportOutcomePill } from '#/components/Prediction/Sport/SportOutcomePill.js';
import { SportTimelineActivityCard } from '#/components/Prediction/Sport/SportTimelineActivityCard.js';
import { isNewPredictionMarket } from '#/helpers/prediction/predictionMarketDisplay.js';
import { inferRenderAs } from '#/helpers/prediction/sportMarketTabs.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import type { BetsActivity, PolymarketSportsMarketData } from '#/providers/types/Firefly.js';
import { SportMarketGroupType } from '#/types/prediction.js';

/** Find the moneyline market within gameData that matches this bet's conditionId. */
function findMatchedMarket(activity: BetsActivity) {
    const markets = activity.gameData?.markets;
    if (!markets?.length) return null;
    return markets.find((m) => m.conditionId === activity.conditionId);
}

/**
 * Decide how a sport activity renders in the timeline:
 * - 'game-cell': 3-column team-vs-team card (Moneyline Yes, or Draw market either side)
 * - 'compact':   existing non-sport compact card (Moneyline No, or any Spread/Total/Other)
 * - null:        non-sport activity (no sportData) — unchanged
 */
function resolveSportDisplayStyle(activity: BetsActivity): 'game-cell' | 'compact' | null {
    if (!activity.sportData) return null;

    const sportsMarketType = (activity.rawData as PolymarketSportsMarketData)?.sportsMarketType;
    if (!sportsMarketType) return 'game-cell'; // fallback: preserve current behavior

    const renderAs = inferRenderAs(sportsMarketType);

    // Non-moneyline → always compact (reuse existing card)
    if (renderAs !== SportMarketGroupType.Moneyline) return 'compact';

    // Moneyline Draw market → game cell for both Yes and No
    const matchedMarket = findMatchedMarket(activity);
    if (matchedMarket?.groupTypeFF === 1) return 'game-cell';

    // Moneyline team: Yes (outcomeIndex 0) → game cell, No → compact
    return (activity.outcomeIndex ?? 0) === 0 ? 'game-cell' : 'compact';
}

/** The settled result of a resolved market; null while it is open or has no outcomes. */
function resolveEndedOutcome(activity: BetsActivity): PredictionEndedOutcome | null {
    const conditionOutcomes = activity.conditionOutcomes ?? [];
    if (activity.umaResolutionStatus !== 'resolved' || !conditionOutcomes.length) return null;

    // The first outcome won when the resolver says so or its price settled at 1.
    const isFirst = activity.resolvedResult === 0 || activity.conditionOutcomePrices?.[0] === '1';
    return { outcome: conditionOutcomes[isFirst ? 0 : 1], isFirst };
}

interface PredictionActivityBodyProps {
    activity: BetsActivity;
    className?: string;
    style?: CSSProperties;
    wrapper?: (children: ReactNode) => ReactNode;
}

export const PredictionActivityBody = memo<PredictionActivityBodyProps>(function PredictionActivityBody({
    activity,
    className,
    style,
    wrapper,
}) {
    const isDarkMode = useIsDarkMode();
    const conditionOutcomes = activity.conditionOutcomes ?? [];
    const outcomeIndex = activity.outcomeIndex ?? 0;
    const isLeft = outcomeIndex === 0;
    const outcome = conditionOutcomes[outcomeIndex] || activity.outcome;

    const containerStyle = {
        '--success-color': isDarkMode ? '#1F4B1A' : '#C1E7BD',
        '--danger-color': isDarkMode ? '#66120D' : '#FFD5D2',
        ...style,
    } as CSSProperties;
    const displayTitle =
        activity.platform === PredictionPlatform.Opinion
            ? compact([activity.parent_title, activity.title]).join(' - ')
            : activity.title;

    const isResolved = activity.umaResolutionStatus === 'resolved';
    const ended = resolveEndedOutcome(activity);

    const outcomePill = (
        <span
            className={cn('inline-flex h-6 items-center rounded-lg px-2 align-middle text-sm font-medium', {
                'bg-success/20 text-success': isLeft,
                'bg-danger/20 text-danger': !isLeft,
            })}
        >
            {outcome}
        </span>
    );

    // Compact card — shared by non-sport activities and sport activities that aren't a
    // moneyline-team "Yes" bet (Moneyline "No", Spread, Totals, Other).
    const compactCard = (
        <>
            <PredictionActivityTxType
                type={activity.side}
                usdcSize={activity.usdcSize}
                price={activity.price}
                outcome={outcomePill}
            />
            <div className="mt-2 flex flex-col gap-3 rounded-2xl border border-line p-4">
                <div className="flex items-center gap-x-2">
                    <PredictionEventImage
                        platform={activity.platform}
                        alt={activity.title}
                        width={40}
                        height={40}
                        className="shrink-0"
                        src={activity.image}
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="line-clamp-1 text-base font-semibold leading-5 text-lightMain">
                            {displayTitle}
                        </span>
                        <PredictionMarketMeta
                            endTime={new Date(activity.endDate || activity.rawData?.endDate || '').getTime()}
                            isNew={isNewPredictionMarket(activity.rawData?.startDate)}
                            ended={ended}
                        />
                    </div>
                </div>
                {/* A trade the backend has not linked to a market yet carries no outcomes or
                    prices, so there is nothing to buy; a settled market shows its result above. */}
                {conditionOutcomes.length > 0 && !isResolved && activity.platform === PredictionPlatform.Polymarket ? (
                    <PredictionActivityRate activity={activity} />
                ) : null}
            </div>
        </>
    );

    const sportStyle = resolveSportDisplayStyle(activity);
    const content =
        sportStyle === 'game-cell' ? (
            <>
                <PredictionActivityTxType
                    type={activity.side}
                    usdcSize={activity.usdcSize}
                    price={activity.price}
                    outcome={<SportOutcomePill activity={activity} />}
                />
                <SportTimelineActivityCard activity={activity} />
            </>
        ) : (
            compactCard
        );

    return (
        <div className={cn('mt-2 block flex-1', className)} style={containerStyle}>
            {wrapper ? wrapper(content) : content}
        </div>
    );
});
