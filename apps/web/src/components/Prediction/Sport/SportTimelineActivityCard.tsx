'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import type { PenaltyKickOutcome } from '@dimensiondev/polymarket/types';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { PenaltyShootoutDots } from '@dimensiondev/ui/PenaltyShootoutDots';
import { SportTennisScoreValue } from '@dimensiondev/ui/SportTennisScoreValue';
import { TextOverflowTooltip } from '@dimensiondev/ui/TextOverflowTooltip';
import { cn } from '@dimensiondev/utils/cn';
import { getReadableTextColor } from '@dimensiondev/utils/getReadableTextColor';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { parseJson } from '@dimensiondev/utils/parseJson';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import dayjs from 'dayjs';
import { memo, type ReactNode } from 'react';

import { Link } from '#/components/Link.js';
import { openPredictionPage } from '#/helpers/openPredictionPage.js';
import { formatPriceCents } from '#/helpers/prediction/category/formatPolymarketSportsEventForUI.js';
import { formatSportPeriod } from '#/helpers/prediction/formatSportPeriod.js';
import {
    abbreviateOutcomeLabel,
    compareScorePair,
    getPenaltyShootoutLoser,
    getScoreValue,
    getTennisSetKey,
    getTieBreakValue,
    matchesTeamLabel,
} from '#/helpers/prediction/sportScoreUtils.js';
import { useLocalizedSportsTeamName } from '#/hooks/prediction/useLocalizedSportsTeamName.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import type {
    BetsActivity,
    PolymarketMarketData,
    SportActivityGameData,
    SportActivityScore,
    SportActivityTeam,
} from '#/providers/types/Firefly.js';

const HOME_FALLBACK_COLOR = '#3DC233';
const AWAY_FALLBACK_COLOR = '#FF3545';

/**
 * The subset of {@link BetsActivity} this card actually reads. Narrowing the prop type lets callers
 * (e.g. the Orb timeline converter) supply just these fields instead of fabricating ~110 required
 * dummy fields across `BetsActivity` + `PolymarketMarketData`. A full `BetsActivity` (with its
 * required `rawData`) still satisfies this — `rawData` is optional here and the Pick is a superset.
 */
export type SportTimelineActivityCardData = Pick<
    BetsActivity,
    'platform' | 'volume' | 'slug' | 'conditionOutcomes' | 'conditionOutcomePrices' | 'sportData' | 'gameData'
> & {
    rawData?: Partial<Pick<PolymarketMarketData, 'outcomes' | 'outcomePrices' | 'startDateIso' | 'startDate' | 'slug'>>;
};

interface SportTimelineActivityCardProps {
    activity: SportTimelineActivityCardData;
    /**
     * When provided, the card body becomes a link to this href via an overlay
     * `<Link>`, while the Home/Draw/Away buy buttons stay clickable above it.
     * Omit for consumers that already wrap the card in a link (e.g.
     * `PredictionActivityItem`) — a link must not be nested inside another link.
     */
    href?: string;
}

interface TeamViewModel {
    name: string;
    abbreviation?: string;
    logo?: string;
    color: string;
    record?: string;
}

interface OutcomeViewModel {
    label: string;
    price?: string;
    outcomeIndex?: number;
    color: string;
    draw?: boolean;
}

function normalizeStringArray(items: string[]) {
    const normalizedItems: string[] = [];

    for (const item of items) {
        const normalizedItem = `${item}`.trim();
        if (normalizedItem) normalizedItems.push(normalizedItem);
    }

    return normalizedItems;
}

function parseStringArray(value: string | string[] | undefined | null): string[] {
    if (!value) return [];
    if (Array.isArray(value)) return normalizeStringArray(value);
    const parsedValue = parseJson<string[]>(value);
    return parsedValue ? normalizeStringArray(parsedValue) : [];
}

function getOutcomeLabels(activity: SportTimelineActivityCardData) {
    const directLabels = activity.conditionOutcomes ?? [];
    const rawLabels = parseStringArray(activity.rawData?.outcomes);
    return rawLabels.length > directLabels.length ? rawLabels : directLabels;
}

function getOutcomePrices(activity: SportTimelineActivityCardData) {
    const directPrices = activity.conditionOutcomePrices ?? [];
    const rawPrices = parseStringArray(activity.rawData?.outcomePrices);
    return rawPrices.length > directPrices.length ? rawPrices : directPrices;
}

function isDrawLabel(label: string | undefined) {
    return label?.trim().toLowerCase() === 'draw';
}

function resolveDrawIndex(labels: string[]) {
    const foundIndex = labels.findIndex(isDrawLabel);
    if (foundIndex >= 0) return foundIndex;
    return labels.length > 2 ? 1 : undefined;
}

function resolveAwayIndex(labels: string[], drawIndex?: number) {
    if (labels.length < 3) return 1;
    return [1, 2].find((index) => index !== drawIndex) ?? 2;
}

function resolveFallbackOutcomeIndex(labels: string[], excluded: Set<number>, preferredIndex: number) {
    if (!excluded.has(preferredIndex)) return preferredIndex;
    const fallbackIndex = labels.findIndex((_, index) => !excluded.has(index));
    return fallbackIndex >= 0 ? fallbackIndex : preferredIndex;
}

function resolveTeamOutcomeIndex(labels: string[], team: TeamViewModel, excluded: Set<number>, preferredIndex: number) {
    const matchedIndex = labels.findIndex((label, index) => !excluded.has(index) && matchesTeamLabel(team, label));
    if (matchedIndex >= 0) return { index: matchedIndex, matched: true };

    return {
        index: resolveFallbackOutcomeIndex(labels, excluded, preferredIndex),
        matched: false,
    };
}

function normalizeTeam(
    team: SportActivityTeam | undefined,
    fallbackLabel: string,
    fallbackColor: string,
): TeamViewModel {
    const name = team?.name?.trim() || team?.abbreviation?.trim() || fallbackLabel;

    return {
        name,
        abbreviation: team?.abbreviation?.trim() || undefined,
        logo: team?.logo,
        color: team?.color || fallbackColor,
        record: team?.record,
    };
}

function resolveTeams(activity: SportTimelineActivityCardData, labels: string[]) {
    const sport = activity.sportData;
    const sportTeams =
        sport?.isDraw && sport.drawTeams?.length === 2
            ? sport.drawTeams
            : sport?.marketTeams?.length === 2
              ? sport.marketTeams
              : sport?.drawTeams?.length === 2
                ? sport.drawTeams
                : [];

    const drawIndex = resolveDrawIndex(labels);
    const awayIndex = resolveAwayIndex(labels, drawIndex);
    const excludedIndexes = new Set<number>();
    if (drawIndex !== undefined) excludedIndexes.add(drawIndex);

    const homeTeam = normalizeTeam(sportTeams[0], labels[0] || 'Home', HOME_FALLBACK_COLOR);
    const awayTeam = normalizeTeam(sportTeams[1], labels[awayIndex] || labels[1] || 'Away', AWAY_FALLBACK_COLOR);
    const homeOutcome = resolveTeamOutcomeIndex(labels, homeTeam, excludedIndexes, 0);
    excludedIndexes.add(homeOutcome.index);
    const awayOutcome = resolveTeamOutcomeIndex(labels, awayTeam, excludedIndexes, awayIndex);

    return {
        homeTeam,
        awayTeam,
        drawIndex,
        homeOutcome,
        awayOutcome,
    };
}

interface MarketOutcome {
    slug: string;
    price: string;
    groupTypeFF: number;
    active?: boolean;
    closed?: boolean;
}

function resolveMarketOutcomes(activity: SportTimelineActivityCardData) {
    const markets = (activity.gameData as SportActivityGameData | undefined)?.markets;
    if (!markets?.length) return null;

    const parsed = markets
        .map((m) => {
            const prices = parseStringArray(m.outcomePrices);
            if (!m.slug || !prices[0]) return null;
            return {
                slug: m.slug,
                price: prices[0], // "Yes" price of this market
                groupTypeFF: m.groupTypeFF ?? -1,
                active: m.active,
                closed: m.closed,
            } as MarketOutcome;
        })
        .filter((m): m is MarketOutcome => m !== null);

    if (parsed.length < 2) return null;

    const home = parsed.find((m) => m.groupTypeFF === 0);
    const draw = parsed.find((m) => m.groupTypeFF === 1);
    const away = parsed.find((m) => m.groupTypeFF === 2);

    // Fallback: if groupTypeFF is missing, use array order (0=home, 1=draw, 2=away)
    return {
        home: home ?? { ...parsed[0], groupTypeFF: 0 },
        draw: draw ?? (parsed.length === 3 ? { ...parsed[1], groupTypeFF: 1 } : undefined),
        away:
            away ??
            (parsed.length === 3
                ? { ...parsed[2], groupTypeFF: 2 }
                : parsed[1]
                  ? { ...parsed[1], groupTypeFF: 2 }
                  : undefined),
    };
}

function getOutcomeButtonLabel(team: TeamViewModel, fallbackLabel: string | undefined): string {
    // Moneyline markets expose generic outcome labels ("Yes"/"No") rather than team names,
    // so always prefer the team's abbreviation/name over the generic label.
    return team.abbreviation || team.name || fallbackLabel || '';
}

function getOutcomeKey(outcome: OutcomeViewModel) {
    if (outcome.outcomeIndex !== undefined) return `${outcome.outcomeIndex}-${outcome.label}`;
    return `${outcome.label}-${outcome.price || ''}-${outcome.color}`;
}

function formatPercent(value: number) {
    if (!Number.isFinite(value) || value <= 0) return '0%';
    if (value < 1) return '<1%';
    return `${Math.round(value)}%`;
}

function getNumericPrice(price: string | undefined) {
    const value = Number.parseFloat(price || '');
    return Number.isFinite(value) ? value : 0;
}

function getLatestScores(scores: SportActivityScore[]) {
    return scores.at(-1)?.score;
}

function resolveWinner(activity: SportTimelineActivityCardData): 'home' | 'away' | 'draw' | undefined {
    const sport = activity.sportData;
    if (!sport?.ended) return undefined;

    if (sport.winResult === 0) return 'home';
    if (sport.winResult === 2) return 'away';
    if (sport.winResult === 1 && sport.isDraw) {
        // Drawn → mute the shootout loser.
        const loser = getPenaltyShootoutLoser(sport.penaltyShootout);
        return loser === 'home' ? 'away' : loser === 'away' ? 'home' : 'draw';
    }

    const latestScores = getLatestScores(sport.scoreShow ?? []);
    const scoreComparison = compareScorePair(latestScores);
    if (scoreComparison > 0) return 'home';
    if (scoreComparison < 0) return 'away';
    return sport.isDraw ? 'draw' : undefined;
}

function formatScore(value: number | undefined) {
    return value === undefined ? '-' : value;
}

function formatVolumeLabel(volume: string | number | undefined) {
    const numericVolume = typeof volume === 'string' ? Number.parseFloat(volume) : volume;
    if (!numericVolume || !Number.isFinite(numericVolume) || numericVolume <= 0) return undefined;
    return `$${nFormatter(numericVolume, 2)}`;
}

function formatStartTime(activity: SportTimelineActivityCardData) {
    const startTime = activity.sportData?.startTime || activity.rawData?.startDateIso || activity.rawData?.startDate;
    if (!startTime) return undefined;

    const timestamp = new Date(startTime).getTime();
    if (!Number.isFinite(timestamp)) return undefined;
    return dayjs(timestamp).format('MMM D h:mm A');
}

function isValidHexColor(color: string | undefined): boolean {
    if (!color) return false;
    const hex = color.trim();
    return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex);
}

function TeamLogo({ team }: { team: TeamViewModel }) {
    const validColor = isValidHexColor(team.color) ? team.color : '#666666';
    const textColor = getReadableTextColor(validColor);

    return (
        <div
            className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg"
            style={{ backgroundColor: team.logo ? undefined : validColor }}
        >
            {team.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={team.logo}
                    alt={team.name || team.abbreviation}
                    className="size-full rounded-lg object-contain"
                />
            ) : (
                <span className="text-sm font-bold leading-5" style={{ color: textColor }} aria-hidden="true">
                    {(team.name || team.abbreviation || '?').slice(0, 3)}
                </span>
            )}
        </div>
    );
}

function TeamColumn({
    team,
    isLoser,
    penaltyOutcomes,
}: {
    team: TeamViewModel;
    isLoser?: boolean;
    penaltyOutcomes?: PenaltyKickOutcome[];
}) {
    const resolveTeamName = useLocalizedSportsTeamName();
    return (
        <div
            className={cn('flex h-full min-w-0 flex-col items-center justify-center gap-2 text-center', {
                'opacity-40': !!isLoser,
            })}
        >
            <TeamLogo team={team} />
            <p className="line-clamp-2 min-h-4 w-full break-words text-micro font-semibold leading-4 text-lightMain md:text-small">
                {resolveTeamName(team.name)}
            </p>
            {penaltyOutcomes?.length ? <PenaltyShootoutDots outcomes={penaltyOutcomes} /> : null}
        </div>
    );
}

function ProbabilityBar({ outcomes }: { outcomes: OutcomeViewModel[] }) {
    const isDarkMode = useIsDarkMode();
    const total = outcomes.reduce((sum, outcome) => sum + getNumericPrice(outcome.price), 0);
    if (total <= 0) return null;

    const [homeOutcome, , awayOutcome] = outcomes.length === 3 ? outcomes : [outcomes[0], undefined, outcomes[1]];
    const homePercent = (getNumericPrice(homeOutcome?.price) / total) * 100;
    const awayPercent = (getNumericPrice(awayOutcome?.price) / total) * 100;

    return (
        <div className="flex h-6 max-w-full items-center justify-center gap-1">
            <span className="shrink-0 text-small font-semibold leading-[17px] text-lightMain">
                {formatPercent(homePercent)}
            </span>
            <div className="flex h-1 w-[52px] shrink-0 gap-0.5 overflow-hidden">
                {outcomes.map((outcome) => {
                    const width = (getNumericPrice(outcome.price) / total) * 100;
                    return (
                        <div
                            key={getOutcomeKey(outcome)}
                            className="h-full min-w-1"
                            style={{
                                width: `${width}%`,
                                backgroundColor: outcome.draw
                                    ? isDarkMode
                                        ? 'rgb(38 42 52)'
                                        : 'rgb(230 230 237)'
                                    : outcome.color,
                            }}
                        />
                    );
                })}
            </div>
            <span className="shrink-0 text-small font-semibold leading-[17px] text-lightMain">
                {formatPercent(awayPercent)}
            </span>
        </div>
    );
}

function ScoreLine({
    activity,
    winner,
}: {
    activity: SportTimelineActivityCardData;
    winner?: 'home' | 'away' | 'draw';
}) {
    const latestScores = getLatestScores(activity.sportData?.scoreShow ?? []);
    const homeScore = getScoreValue(latestScores, 0);
    const awayScore = getScoreValue(latestScores, 1);

    return (
        <div className="flex h-6 items-center justify-center gap-1 text-base font-semibold leading-6 text-lightMain">
            <span className={cn({ 'opacity-40': winner === 'away' })}>{formatScore(homeScore)}</span>
            <span>-</span>
            <span className={cn({ 'opacity-40': winner === 'home' })}>{formatScore(awayScore)}</span>
        </div>
    );
}

function TennisScore({ scores }: { scores: SportActivityScore[] }) {
    return (
        <div className="flex max-w-full items-center justify-center gap-3 text-base font-semibold leading-6">
            {scores.map((score, index) => {
                const comparison = compareScorePair(score.score, score.memo);
                return (
                    <div
                        key={getTennisSetKey(scores, index)}
                        className="flex min-w-0 flex-col items-center justify-center gap-1"
                    >
                        <SportTennisScoreValue
                            value={getScoreValue(score.score, 0)}
                            tieBreakScore={getTieBreakValue(score.memo, 0)}
                            muted={comparison < 0}
                        />
                        <SportTennisScoreValue
                            value={getScoreValue(score.score, 1)}
                            tieBreakScore={getTieBreakValue(score.memo, 1)}
                            muted={comparison > 0}
                        />
                    </div>
                );
            })}
        </div>
    );
}

function StatusLine({ activity }: { activity: SportTimelineActivityCardData }) {
    const sport = activity.sportData;
    if (!sport) return null;

    if (sport.live) {
        return (
            <div className="flex h-6 items-center justify-center gap-1.5 text-xs font-medium leading-[14px]">
                <span className="text-danger">
                    <Trans>LIVE</Trans>
                </span>
                {sport.periodShow ? (
                    <>
                        <span className="size-1.5 rounded-full bg-danger" />
                        <span className="whitespace-nowrap text-lightMain">{formatSportPeriod(sport.periodShow)}</span>
                    </>
                ) : null}
            </div>
        );
    }

    if (sport.ended) {
        return (
            <div className="flex h-6 items-center justify-center text-xs font-medium leading-[14px] text-lightMain">
                <Trans>FINAL</Trans>
            </div>
        );
    }

    const startTime = formatStartTime(activity);
    return startTime ? (
        <div className="flex h-6 items-center justify-center whitespace-nowrap text-micro font-medium leading-[14px] text-lightMain md:text-xs">
            {startTime}
        </div>
    ) : null;
}

function MetaLine({ activity }: { activity: SportTimelineActivityCardData }) {
    const volumeLabel = formatVolumeLabel(activity.volume);
    const metaItems = [volumeLabel, activity.sportData?.leagueName].filter(Boolean);
    if (!metaItems.length) return null;

    return <p className="truncate text-small leading-[17px] text-second">{metaItems.join(' · ')}</p>;
}

function CenterColumn({
    activity,
    outcomes,
    winner,
}: {
    activity: SportTimelineActivityCardData;
    outcomes: OutcomeViewModel[];
    winner?: 'home' | 'away' | 'draw';
}) {
    const sport = activity.sportData;
    const scores = sport?.scoreShow ?? [];
    const showTennisScore = (sport?.scoreType === 2 || scores.length > 1) && scores.length > 1;

    let topContent: ReactNode = null;
    if (showTennisScore) {
        topContent = <TennisScore scores={scores} />;
    } else if (sport?.live || sport?.ended) {
        topContent = <ScoreLine activity={activity} winner={winner} />;
    } else {
        topContent = <ProbabilityBar outcomes={outcomes} />;
    }

    return (
        <div className="flex h-full min-w-0 flex-col items-center justify-center gap-1 text-center md:gap-2">
            {topContent}
            <StatusLine activity={activity} />
            <MetaLine activity={activity} />
        </div>
    );
}

function SportTimelineOutcomeButton({ slug, outcome }: { slug?: string; outcome: OutcomeViewModel }) {
    const isDarkMode = useIsDarkMode();
    const canOpen = !!slug && outcome.outcomeIndex !== undefined;
    const [{ loading }, handleOpenPredictionPage] = useAsyncFn(async () => {
        if (!slug || outcome.outcomeIndex === undefined) return;
        await openPredictionPage(slug, { outcome: outcome.outcomeIndex });
    }, [slug, outcome.outcomeIndex]);

    const validColor = isValidHexColor(outcome.color) ? outcome.color : '#8B5CF6';
    const textColor = getReadableTextColor(validColor);

    return (
        <ClickableButton
            className="flex h-9 w-full items-center justify-center gap-1 overflow-hidden rounded-lg px-2 text-xs leading-6 disabled:opacity-60 md:text-sm"
            style={
                outcome.draw
                    ? {
                          backgroundColor: isDarkMode ? 'rgb(38 42 52)' : 'rgb(230 230 237)',
                          color: 'var(--color-light-main, #181818)',
                      }
                    : { backgroundColor: validColor, color: textColor }
            }
            data-prevent-progress
            disabled={!canOpen}
            loading={loading}
            type="button"
            onClick={(event) => {
                // Stop the click from also firing the card's overlay link (or a
                // wrapping link in PredictionActivityItem) — the buy button opens
                // the wallet bet page on its own.
                event.preventDefault();
                event.stopPropagation();
                if (!canOpen || loading) return;
                handleOpenPredictionPage();
            }}
        >
            <TextOverflowTooltip content={outcome.label}>
                <span className="min-w-0 truncate font-medium uppercase opacity-80">{outcome.label}</span>
            </TextOverflowTooltip>
            <span className="shrink-0 font-bold">{formatPriceCents(outcome.price)}</span>
        </ClickableButton>
    );
}

export const SportTimelineActivityCard = memo<SportTimelineActivityCardProps>(function SportTimelineActivityCard({
    activity,
    href,
}) {
    const isDarkMode = useIsDarkMode();
    const sport = activity.sportData;
    if (!sport) return null;

    const labels = getOutcomeLabels(activity);
    const prices = getOutcomePrices(activity);
    const {
        homeTeam,
        awayTeam,
        drawIndex,
        homeOutcome: homeOutcomeMeta,
        awayOutcome: awayOutcomeMeta,
    } = resolveTeams(activity, labels);
    const slug = activity.rawData?.slug || activity.slug;
    const winner = resolveWinner(activity);
    const isFinal = !!sport.ended || !!sport.closed;
    const canShowButtons = !isFinal && activity.platform === PredictionPlatform.Polymarket;

    const marketOutcomes = resolveMarketOutcomes(activity);

    const homeOutcome: OutcomeViewModel = {
        label: abbreviateOutcomeLabel(getOutcomeButtonLabel(homeTeam, labels[homeOutcomeMeta.index])),
        price: marketOutcomes?.home?.price ?? prices[homeOutcomeMeta.index],
        outcomeIndex: marketOutcomes?.home ? 0 : homeOutcomeMeta.index,
        color: homeTeam.color,
    };
    const awayOutcome: OutcomeViewModel = {
        label: abbreviateOutcomeLabel(getOutcomeButtonLabel(awayTeam, labels[awayOutcomeMeta.index])),
        price: marketOutcomes?.away?.price ?? prices[awayOutcomeMeta.index],
        outcomeIndex: marketOutcomes?.away ? 0 : awayOutcomeMeta.index,
        color: awayTeam.color,
    };
    const drawOutcome =
        sport.isDraw && (drawIndex !== undefined || marketOutcomes?.draw)
            ? {
                  label: t`DRAW`,
                  price: marketOutcomes?.draw?.price ?? (drawIndex !== undefined ? prices[drawIndex] : undefined),
                  outcomeIndex: marketOutcomes?.draw ? 0 : drawIndex,
                  color: isDarkMode ? 'rgb(38 42 52)' : 'rgb(230 230 237)',
                  draw: true,
              }
            : undefined;
    const outcomes = drawOutcome ? [homeOutcome, drawOutcome, awayOutcome] : [homeOutcome, awayOutcome];

    const homeSlug = marketOutcomes?.home?.slug ?? slug;
    const drawSlug = marketOutcomes?.draw?.slug ?? slug;
    const awaySlug = marketOutcomes?.away?.slug ?? slug;

    const penaltyShootout = sport.penaltyShootout;

    return (
        <div className="relative mt-2 rounded-2xl border border-line p-3 md:p-4">
            {href ? <Link href={href} className="absolute inset-0 z-0 rounded-2xl" aria-label={t`View match`} /> : null}
            <div className={cn('relative', href && 'pointer-events-none z-10')}>
                <div className="grid w-full grid-cols-[minmax(84px,156px)_minmax(88px,1fr)_minmax(84px,156px)] items-center gap-2">
                    <TeamColumn team={homeTeam} isLoser={winner === 'away'} penaltyOutcomes={penaltyShootout?.home} />
                    <CenterColumn activity={activity} outcomes={outcomes} winner={winner} />
                    <TeamColumn team={awayTeam} isLoser={winner === 'home'} penaltyOutcomes={penaltyShootout?.away} />
                </div>
                {canShowButtons ? (
                    <div className={cn('mt-2 grid grid-cols-3 gap-2', href && 'pointer-events-auto relative z-20')}>
                        <SportTimelineOutcomeButton slug={homeSlug} outcome={homeOutcome} />
                        {drawOutcome ? <SportTimelineOutcomeButton slug={drawSlug} outcome={drawOutcome} /> : <div />}
                        <SportTimelineOutcomeButton slug={awaySlug} outcome={awayOutcome} />
                    </div>
                ) : null}
            </div>
        </div>
    );
});
