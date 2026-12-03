'use client';

import { useRouter } from '@bprogress/next';
import { PredictionPlatform } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { LiveIcon } from '@dimensiondev/icons/LiveIcon';
import type { PenaltyKickOutcome } from '@dimensiondev/polymarket/types';
import { ActiveTag } from '@dimensiondev/ui/ActiveTag';
import { AnimatedText } from '@dimensiondev/ui/AnimatedText';
import { actionButtonClassName } from '@dimensiondev/ui/actionButtonClassName';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { PenaltyShootoutDots } from '@dimensiondev/ui/PenaltyShootoutDots';
import { SportScoreWithPenalty } from '@dimensiondev/ui/SportScoreWithPenalty';
import { TextOverflowTooltip } from '@dimensiondev/ui/TextOverflowTooltip';
import { cn } from '@dimensiondev/utils/cn';
import { getReadableTextColor } from '@dimensiondev/utils/getReadableTextColor';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { type CSSProperties, memo, type MouseEvent, type ReactNode } from 'react';

import { Link } from '#/components/Link.js';
import { PredictionBookmarkButton } from '#/components/Prediction/PredictionBookmarkButton.js';
import { SportTeamAvatar } from '#/components/Prediction/Sport/SportTeamAvatar.js';
import { FIFA_SLUG } from '#/constants/bets.js';
import { openPredictionPage } from '#/helpers/openPredictionPage.js';
import {
    parseSportsPriceCentsLabel,
    type PredictionSportsCellViewModel,
    type PredictionSportsDrawOutcomeForUI,
    type PredictionSportsTeamForUI,
} from '#/helpers/prediction/category/formatPolymarketSportsEventForUI.js';
import { getPenaltyScore } from '#/helpers/prediction/penaltyShootout.js';
import { isPenaltyPeriod } from '#/helpers/prediction/sportScoreUtils.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { useLocalizedSportsTeamName } from '#/hooks/prediction/useLocalizedSportsTeamName.js';

interface Props {
    model: PredictionSportsCellViewModel;
    className?: string;
    onLinkClick?: () => void;
    prefetch?: boolean;
}

function isValidHexColor(color: string | undefined): color is string {
    if (!color) return false;
    const hex = color.replace('#', '').trim();
    return /^[0-9A-Fa-f]{3}$|^[0-9A-Fa-f]{6}$/.test(hex);
}

export const PredictionSportsCell = memo<Props>(function PredictionSportsCell({
    model,
    className,
    onLinkClick,
    prefetch,
}) {
    const eventHref = RouteResolver.betsEventDetail(PredictionPlatform.Polymarket, model.eventSlug, {
        appendRoot: false,
    });
    const resolveTeamName = useLocalizedSportsTeamName();

    return (
        <div
            className={cn(
                'border-line bg-lightBottom dark:bg-darkBottom relative flex flex-col gap-3 rounded-2xl border p-4 transition-colors hover:opacity-95',
                className,
            )}
        >
            <Link
                href={eventHref}
                prefetch={prefetch}
                className="absolute inset-0 z-0 rounded-2xl"
                onClick={onLinkClick}
                aria-label={t`View ${resolveTeamName(model.homeTeam.name)} vs ${resolveTeamName(model.awayTeam.name)}`}
            />
            <div className="pointer-events-none relative z-10 flex flex-col gap-3">
                <SportsCellHeader model={model} />
                <SportsCellBody model={model} />
            </div>
        </div>
    );
});

const SportsCellHeader = memo<{ model: PredictionSportsCellViewModel }>(function SportsCellHeader({ model }) {
    const isFifa = model.eventSlug.startsWith(FIFA_SLUG);
    // FIFA games always expose the dedicated broadcast; others keep the live-only livestream link.
    const showStream = isFifa || (model.gamePhase === 'live' && !!model.livestreamUrl);

    return (
        <div className="flex h-7 items-center justify-between gap-2">
            <SportsCellHeaderInfo model={model} />
            <div className="pointer-events-auto relative z-20 flex items-center gap-2">
                <PredictionBookmarkButton
                    eventId={model.eventId}
                    eventSlug={model.eventSlug}
                    bookmarked={model.hasBookmarked}
                />
                {showStream ? <LivestreamButton eventSlug={model.eventSlug} isFifa={isFifa} /> : null}
            </div>
        </div>
    );
});

const SportsCellHeaderInfo = memo<{ model: PredictionSportsCellViewModel }>(function SportsCellHeaderInfo({ model }) {
    switch (model.gamePhase) {
        case 'live':
            return <LiveSportsCellHeader model={model} />;
        case 'finished':
            return <FinishedSportsCellHeader model={model} />;
        default:
            return <ScheduledSportsCellHeader model={model} />;
    }
});

const LiveSportsCellHeader = memo<{ model: PredictionSportsCellViewModel }>(function LiveSportsCellHeader({ model }) {
    const isPenalty = isPenaltyPeriod(model.statusLabel) || !!model.penaltyShootout;
    return (
        <div className="text-small flex min-w-0 flex-1 items-center gap-2 whitespace-nowrap leading-[17px]">
            <div className="flex shrink-0 items-center gap-0.5">
                <span className="inline-flex overflow-visible p-px">
                    <ActiveTag variant="danger" />
                </span>
                <span className="text-danger font-medium">
                    <Trans>LIVE</Trans>
                </span>
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                {isPenalty ? (
                    <span className="text-danger shrink-0 font-semibold">
                        <Trans>PENALTY</Trans>
                    </span>
                ) : model.statusLabel ? (
                    <span className="text-main shrink-0 font-semibold">{model.statusLabel}</span>
                ) : null}
                <HeaderMeta volumeLabel={model.volumeLabel} leagueLabel={model.leagueLabel} />
            </div>
        </div>
    );
});

const ScheduledSportsCellHeader = memo<{ model: PredictionSportsCellViewModel }>(function ScheduledSportsCellHeader({
    model,
}) {
    return (
        <div className="text-small flex min-w-0 flex-1 items-center gap-2 overflow-hidden whitespace-nowrap leading-[17px]">
            {model.scheduledTimeLabel ? (
                <span className="bg-bg text-main flex h-7 shrink-0 items-center rounded-lg px-2 font-semibold">
                    {model.scheduledTimeLabel}
                </span>
            ) : null}
            <HeaderMeta volumeLabel={model.volumeLabel} leagueLabel={model.leagueLabel} className="font-normal" />
        </div>
    );
});

const FinishedSportsCellHeader = memo<{ model: PredictionSportsCellViewModel }>(function FinishedSportsCellHeader({
    model,
}) {
    return (
        <div className="text-small flex min-w-0 flex-1 items-center gap-2 overflow-hidden whitespace-nowrap leading-[17px]">
            <span className="text-main shrink-0 font-semibold">
                <Trans>FINAL</Trans>
            </span>
            <HeaderMeta volumeLabel={model.volumeLabel} leagueLabel={model.leagueLabel} className="font-normal" />
        </div>
    );
});

const HeaderMeta = memo<{
    volumeLabel?: string;
    leagueLabel?: string;
    className?: string;
}>(function HeaderMeta({ volumeLabel, leagueLabel, className }) {
    const metaParts = [volumeLabel, leagueLabel].filter(Boolean);
    if (!metaParts.length) return null;

    return <span className={cn('text-second truncate', className)}>{metaParts.join(' · ')}</span>;
});

const LivestreamButton = memo<{ eventSlug: string; isFifa: boolean }>(function LivestreamButton({ eventSlug, isFifa }) {
    const router = useRouter();

    const handleClick = (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        router.push(
            RouteResolver.betsEventDetail(PredictionPlatform.Polymarket, eventSlug, {
                appendRoot: false,
                chartView: 'stream',
            }),
        );
    };

    return (
        <IconButton
            icon={LiveIcon}
            label={isFifa ? t`Watch Stream` : t`Open livestream`}
            className="text-second hover:text-main pointer-events-auto relative z-20"
            onClick={handleClick}
        />
    );
});

const OUTCOME_BUTTON_WIDTH_CLASS = 'h-9 flex-1 min-w-0 shrink-0 md:w-32';

const SportsCellBody = memo<{ model: PredictionSportsCellViewModel }>(function SportsCellBody({ model }) {
    const showActions =
        model.gamePhase !== 'finished' &&
        (model.layout === 'binary' || (model.layout === 'threeWay' && model.drawOutcome));

    return (
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="flex min-w-0 flex-1 flex-col gap-3">
                <TeamInfoRow
                    team={model.homeTeam}
                    gamePhase={model.gamePhase}
                    penaltyOutcomes={model.penaltyShootout?.home}
                />
                <TeamInfoRow
                    team={model.awayTeam}
                    gamePhase={model.gamePhase}
                    penaltyOutcomes={model.penaltyShootout?.away}
                />
            </div>
            {showActions ? (
                <div className="pointer-events-auto relative z-20 flex w-full flex-row gap-2 md:w-32 md:shrink-0 md:flex-col md:gap-3">
                    <OutcomePriceButton team={model.homeTeam} className={OUTCOME_BUTTON_WIDTH_CLASS} />
                    {model.layout === 'threeWay' && model.drawOutcome ? (
                        <DrawOutcomePriceButton draw={model.drawOutcome} className={OUTCOME_BUTTON_WIDTH_CLASS} />
                    ) : null}
                    <OutcomePriceButton team={model.awayTeam} className={OUTCOME_BUTTON_WIDTH_CLASS} />
                </div>
            ) : null}
        </div>
    );
});

const TeamInfoRow = memo<{
    team: PredictionSportsTeamForUI;
    gamePhase: PredictionSportsCellViewModel['gamePhase'];
    penaltyOutcomes?: PenaltyKickOutcome[];
}>(function TeamInfoRow({ team, gamePhase, penaltyOutcomes }) {
    const isFinished = gamePhase === 'finished';
    const showLoserStyle = isFinished && team.isLoser;
    const resolveTeamName = useLocalizedSportsTeamName();
    const hasPenaltyDots = !!penaltyOutcomes && penaltyOutcomes.length > 0;
    const penaltyScore = getPenaltyScore(penaltyOutcomes);

    return (
        <div className="flex min-w-0 items-center gap-2">
            {typeof team.score === 'number' ? (
                <span
                    className={cn(
                        'flex h-9 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold',
                        team.isWinner
                            ? 'bg-main dark:bg-bg text-white'
                            : showLoserStyle
                              ? 'bg-bg text-secondary'
                              : 'bg-bg text-main',
                    )}
                >
                    <SportScoreWithPenalty score={team.score} penaltyScore={penaltyScore} />
                </span>
            ) : null}
            <SportTeamAvatar
                logo={team.logo}
                name={team.name}
                abbreviation={team.abbreviation}
                color={team.color}
                className={showLoserStyle ? 'opacity-40' : ''}
            />
            <div className="flex min-w-0 flex-col gap-1">
                <div className="flex min-w-0 items-center gap-2">
                    <span
                        className={cn(
                            'truncate text-sm font-semibold leading-[18px]',
                            showLoserStyle ? 'text-secondary' : 'text-main',
                        )}
                    >
                        {resolveTeamName(team.name)}
                    </span>
                    {team.record ? (
                        <span className="text-secondary shrink-0 text-sm font-medium leading-[18px]">
                            {team.record}
                        </span>
                    ) : null}
                </div>
                {hasPenaltyDots ? <PenaltyShootoutDots outcomes={penaltyOutcomes} /> : null}
            </div>
        </div>
    );
});

function stopCardNavigation(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
}

const AnimatedPriceCents = memo<{ priceCents: string; className?: string }>(function AnimatedPriceCents({
    priceCents,
    className,
}) {
    const { amount, unit } = parseSportsPriceCentsLabel(priceCents);

    return (
        <span className={cn('inline-flex items-center leading-6', className)}>
            <AnimatedText className="shrink-0" text={amount} />
            {unit ? <span className="shrink-0">{unit}</span> : null}
        </span>
    );
});

interface SportsOutcomePriceButtonProps extends ClickableButtonProps {
    marketSlug?: string;
    outcomeIndex?: number;
    className: string;
    style?: CSSProperties;
    children: ReactNode;
}

const SportsOutcomePriceButton = memo<SportsOutcomePriceButtonProps>(function SportsOutcomePriceButton({
    marketSlug,
    outcomeIndex = 0,
    className,
    style,
    children,
    ...rest
}) {
    const [{ loading }, handleOpen] = useAsyncFn(async () => {
        if (!marketSlug) return;
        await openPredictionPage(marketSlug, { outcome: outcomeIndex });
    }, [marketSlug, outcomeIndex]);

    return (
        <ClickableButton
            type="button"
            className={cn('pointer-events-auto relative z-20', className)}
            style={style}
            data-prevent-progress
            loading={loading}
            onClick={(event) => {
                stopCardNavigation(event);
                if (!marketSlug || loading) return;
                void handleOpen();
            }}
            {...rest}
        >
            {children}
        </ClickableButton>
    );
});

const DrawOutcomePriceButton = memo<{
    draw: PredictionSportsDrawOutcomeForUI;
    className: string;
}>(function DrawOutcomePriceButton({ draw, className }) {
    return (
        <TextOverflowTooltip
            content={
                <span className="truncate whitespace-nowrap font-medium opacity-80">
                    <Trans>DRAW</Trans>
                </span>
            }
        >
            {(ref) => {
                return (
                    <SportsOutcomePriceButton
                        marketSlug={draw.marketSlug}
                        outcomeIndex={draw.outcomeIndex}
                        className={cn(
                            'bg-bg text-main flex items-center justify-center gap-1 rounded-lg px-4 text-sm',
                            className,
                        )}
                    >
                        <span className="truncate whitespace-nowrap font-medium opacity-80" ref={ref}>
                            <Trans>DRAW</Trans>
                        </span>
                        <AnimatedPriceCents className="font-bold" priceCents={draw.priceCents} />
                    </SportsOutcomePriceButton>
                );
            }}
        </TextOverflowTooltip>
    );
});

const OutcomePriceButton = memo<{
    team: PredictionSportsTeamForUI;
    className: string;
}>(function OutcomePriceButton({ team, className }) {
    const abbreviation = team.abbreviation?.toUpperCase();
    const resolveTeamName = useLocalizedSportsTeamName();
    const validColor = isValidHexColor(team.color) ? team.color : undefined;

    return (
        <TextOverflowTooltip
            content={<span className="text-sm font-bold uppercase">{abbreviation || resolveTeamName(team.name)}</span>}
        >
            {(ref) => {
                return (
                    <SportsOutcomePriceButton
                        marketSlug={team.marketSlug}
                        outcomeIndex={team.outcomeIndex}
                        className={cn(
                            validColor
                                ? 'flex items-center justify-center gap-1 rounded-lg px-2 text-sm'
                                : actionButtonClassName({
                                      variant: 'primary',
                                      size: 'sm',
                                      className: 'gap-1',
                                  }),
                            className,
                        )}
                        style={
                            validColor
                                ? { backgroundColor: validColor, color: getReadableTextColor(validColor) }
                                : undefined
                        }
                    >
                        {abbreviation ? (
                            <span className="min-w-0 truncate font-medium" ref={ref}>
                                {abbreviation}
                            </span>
                        ) : null}
                        <AnimatedPriceCents className="font-bold" priceCents={team.priceCents} />
                    </SportsOutcomePriceButton>
                );
            }}
        </TextOverflowTooltip>
    );
});
