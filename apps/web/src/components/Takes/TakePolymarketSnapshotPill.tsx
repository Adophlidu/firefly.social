'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, useContext, useMemo } from 'react';

import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import type { Lpt1PositionOutput } from '#/helpers/lpt1.js';
import { resolvePositionMarketContext } from '#/helpers/prediction/lpt1PositionDisplay.js';
import { resolveOutcomeTeam } from '#/helpers/prediction/sportScoreUtils.js';
import { formatTakeBadgeUsd } from '#/helpers/takes/takeBadges.js';
import type { BetsEventDataForUI } from '#/types/prediction.js';

/** The slice of a Polymarket event the pill reads: markets name the position, teams colour it. */
export type TakePolymarketBadgeEvent = Pick<BetsEventDataForUI, 'markets' | 'sportData'>;

export interface TakePolymarketSnapshotPillProps {
    /** The post's legacy position (`readTakeBadgeSnapshot`). */
    position: Lpt1PositionOutput;
    /**
     * The event the position is in. Left out, the pill reads the event page's
     * PredictionContext; `null` means no event (the market is not resolvable yet).
     * The legacy comment footer passes the event it loads from the post's tags.
     */
    event?: TakePolymarketBadgeEvent | null;
    className?: string;
}

/**
 * The author's publish-time Polymarket position as two Figma-fidelity pills:
 * an optional gray market-title pill + a colored `{outcome} − ${cost}` pill
 * (cost = shares × entry price). The market title and the outcome label
 * (tag-encoded positions carry only the 0/1 index) are resolved here, from the
 * event's markets, so the pill shows the real option ("Argentina", "ENG", …)
 * instead of a bare Yes/No; the held side's team colour comes from the event's
 * sport teams, else green (index 0) / magenta (index 1).
 */
export const TakePolymarketSnapshotPill = memo(function TakePolymarketSnapshotPill({
    position,
    event: eventProp,
    className,
}: TakePolymarketSnapshotPillProps) {
    const { event: contextEvent } = useContext(PredictionContext);
    const event = eventProp === undefined ? contextEvent : eventProp;
    const { marketTitle, outcomeLabel } = useMemo(
        () => resolvePositionMarketContext(position, event?.markets),
        [position, event?.markets],
    );

    const isYesSide = position.outcomeIndex === 0;
    // Prefer the position's own label, then the market-resolved label (tag-
    // encoded positions have none), then a bare Yes/No fallback.
    const outcome = position.outcome || outcomeLabel || (isYesSide ? 'Yes' : 'No');

    // A binary Yes/No market whose title IS the bet target (e.g. "Draw",
    // "Argentina") collapses to a single pill "Argentina - $1" — the subject is
    // the meaningful selection and a bare Yes/No would be redundant. But a Yes/No
    // QUESTION market (title ends with "?", e.g. "Will the Match Go to a Penalty
    // Shootout?") makes the answer the selection, so keep two pills and show the
    // Yes/No explicitly. The trailing-"?" check also matches the full-width "?"
    // because CJK locales localize the Polymarket title (e.g. a question market
    // title renders as "比赛会进入加时赛吗？"). Descriptive outcomes (ENG, Over/Under)
    // always use two pills.
    const isBinaryOutcome = outcome === 'Yes' || outcome === 'No';
    const isQuestionMarket = isBinaryOutcome && !!marketTitle && /[?？]$/.test(marketTitle.trim());
    const collapseToMarket = isBinaryOutcome && !!marketTitle && !isQuestionMarket;
    const displayOutcome = collapseToMarket ? marketTitle : outcome;

    // Resolve the held side's team color from the displayed selection; fall back
    // to the default green (Yes/home) / magenta (No/away) shades by outcomeIndex
    // when it isn't a team (Draw, O/U, or the team has no color).
    const team = resolveOutcomeTeam(displayOutcome, event?.sportData?.homeTeam, event?.sportData?.awayTeam);
    const teamColor = team?.color;
    const color = teamColor ?? (isYesSide ? '#3dc233' : '#d23d7b');
    const backgroundColor = teamColor ? `${teamColor}1a` : isYesSide ? 'rgba(61,194,51,0.1)' : 'rgba(210,61,123,0.12)';

    return (
        <span className={cn('mb-1 mr-auto inline-flex max-w-full items-center gap-1', className)}>
            {marketTitle && !collapseToMarket ? (
                <span
                    className="inline-flex h-6 min-w-0 items-center truncate rounded-lg px-2 text-sm font-semibold"
                    style={{ color: '#181818', backgroundColor: '#f5f5f9' }}
                >
                    {marketTitle}
                </span>
            ) : null}
            <span
                className="inline-flex h-6 shrink-0 items-center rounded-lg px-2 text-sm font-medium"
                style={{ color, backgroundColor }}
            >
                {displayOutcome} - {formatTakeBadgeUsd(position.shares * position.price)}
            </span>
        </span>
    );
});
