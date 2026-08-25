'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ActiveTag } from '@dimensiondev/ui/ActiveTag';
import { AnimatedText } from '@dimensiondev/ui/AnimatedText';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { PenaltyShootoutDots } from '@dimensiondev/ui/PenaltyShootoutDots';
import { SportScoreWithPenalty } from '@dimensiondev/ui/SportScoreWithPenalty';
import { TextOverflowTooltip } from '@dimensiondev/ui/TextOverflowTooltip';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { type CSSProperties, memo, type MouseEvent, type ReactNode, type SVGProps } from 'react';

import { Link } from '#/components/Link.js';
import { PredictionBookmarkButton } from '#/components/Prediction/PredictionBookmarkButton.js';
import { SportTeamAvatar } from '#/components/Prediction/Sport/SportTeamAvatar.js';
import { FIFA_SLUG } from '#/constants/bets.js';
import { useRouter } from '#/esm/navigation.js';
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
import type { PenaltyKickOutcome } from '#/types/prediction.js';

interface Props {
    model: PredictionSportsCellViewModel;
    className?: string;
    onLinkClick?: () => void;
    prefetch?: boolean;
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
            className={classNames(
                'relative flex flex-col gap-3 rounded-2xl border border-secondaryLine bg-lightBottom p-4 transition-colors hover:opacity-95 dark:bg-darkBottom',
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
        <div className="flex min-w-0 flex-1 items-center gap-2 whitespace-nowrap text-[13px] leading-[17px]">
            <div className="flex shrink-0 items-center gap-0.5">
                <span className="inline-flex overflow-visible p-px">
                    <ActiveTag variant="danger" />
                </span>
                <span className="font-medium text-danger">
                    <Trans>LIVE</Trans>
                </span>
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                {isPenalty ? (
                    <span className="shrink-0 font-semibold text-danger">
                        <Trans>PENALTY</Trans>
                    </span>
                ) : model.statusLabel ? (
                    <span className="shrink-0 font-semibold text-main">{model.statusLabel}</span>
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
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden whitespace-nowrap text-[13px] leading-[17px]">
            {model.scheduledTimeLabel ? (
                <span className="flex h-7 shrink-0 items-center rounded-lg bg-bg px-2 font-semibold text-main">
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
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden whitespace-nowrap text-[13px] leading-[17px]">
            <span className="shrink-0 font-semibold text-main">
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

    return <span className={classNames('truncate text-second', className)}>{metaParts.join(' · ')}</span>;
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

    const button = (
        <button
            type="button"
            className="pointer-events-auto relative z-20 flex size-5 shrink-0 items-center justify-center text-second hover:text-main"
            onClick={handleClick}
            aria-label={isFifa ? t`Watch Stream` : t`Open livestream`}
        >
            <LivestreamBroadcastIcon width={20} height={20} />
        </button>
    );

    if (!isFifa) return button;

    return (
        <Tooltip content={t`Watch Stream`} placement="top">
            {button}
        </Tooltip>
    );
});

const LivestreamBroadcastIcon = memo(function LivestreamBroadcastIcon(props: SVGProps<SVGSVGElement>) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width={20}
            height={20}
            fill="none"
            viewBox="0 0 20 20"
            aria-hidden
            {...props}
        >
            <path
                fill="currentColor"
                d="M14.7122 2.01866C14.9577 2.2637 14.9602 2.65948 14.7196 2.90757L14.7122 2.91505L13.2838 4.34069H15.9375C17.3182 4.34069 18.4375 5.45999 18.4375 6.84069V15.5907C18.4375 16.9714 17.3182 18.0907 15.9375 18.0907H4.0625C2.6818 18.0907 1.5625 16.9714 1.5625 15.5907V6.84069C1.5625 5.45999 2.6818 4.34069 4.0625 4.34069H6.72029L5.29195 2.91505C5.04395 2.66751 5.04395 2.26618 5.29195 2.01866C5.53994 1.77112 5.94203 1.77112 6.19004 2.01866L8.51648 4.34069H11.4877L13.8141 2.01866C14.0621 1.77112 14.4642 1.77112 14.7122 2.01866ZM15.9375 5.59069H4.0625C3.37904 5.59069 2.82371 6.13921 2.81268 6.82003L2.8125 6.84069V15.5907C2.8125 16.2741 3.36102 16.8295 4.04184 16.8405L4.0625 16.8407H15.9375C16.621 16.8407 17.1763 16.2922 17.1873 15.6114L17.1875 15.5907V6.84069C17.1875 6.15034 16.6279 5.59069 15.9375 5.59069ZM8.57422 7.97351C8.8048 7.97351 9.03193 8.03808 9.23828 8.16882L12.6172 10.2587C13.197 10.6133 13.3791 11.384 13.0078 11.9774C12.9127 12.1407 12.77 12.2823 12.5977 12.3876L9.21875 14.4383C8.6293 14.7909 7.8615 14.6016 7.5 14.0087C7.38656 13.8152 7.32422 13.5914 7.32422 13.3641V9.22351C7.32422 8.53353 7.88336 7.97351 8.57422 7.97351ZM8.59758 9.42167C8.58231 9.44636 8.57422 9.47482 8.57422 9.50386V13.0865C8.57422 13.1142 8.58159 13.1414 8.59558 13.1654C8.60956 13.1893 8.62966 13.2091 8.65382 13.2227C8.67797 13.2363 8.70531 13.2432 8.73302 13.2428C8.76073 13.2423 8.78783 13.2345 8.81152 13.2201L11.7351 11.4457C11.758 11.4318 11.7769 11.4123 11.7901 11.389C11.8032 11.3658 11.8102 11.3395 11.8103 11.3128C11.8104 11.286 11.8037 11.2597 11.7907 11.2363C11.7777 11.2129 11.759 11.1933 11.7362 11.1792L8.81266 9.37097C8.77741 9.34917 8.73495 9.34226 8.69462 9.35176C8.65429 9.36127 8.61938 9.38641 8.59758 9.42165V9.42167Z"
            />
        </svg>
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
        <div className={classNames('flex min-w-0 items-center gap-2', showLoserStyle ? 'opacity-40' : '')}>
            {typeof team.score === 'number' ? (
                <span
                    className={classNames(
                        'flex h-9 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold',
                        team.isWinner ? 'bg-main text-white dark:bg-bg' : 'bg-bg text-main',
                    )}
                >
                    <SportScoreWithPenalty score={team.score} penaltyScore={penaltyScore} />
                </span>
            ) : null}
            <SportTeamAvatar logo={team.logo} name={team.name} abbreviation={team.abbreviation} color={team.color} />
            <div className="flex min-w-0 flex-col gap-1">
                <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm font-semibold leading-[18px] text-main">
                        {resolveTeamName(team.name)}
                    </span>
                    {team.record ? (
                        <span className="shrink-0 text-sm font-medium leading-[18px] text-second">{team.record}</span>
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
        <span className={classNames('inline-flex items-center leading-6', className)}>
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
            className={classNames('pointer-events-auto relative z-20', className)}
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
                        className={classNames(
                            'flex items-center justify-center gap-1 rounded-lg bg-bg px-4 text-sm text-main',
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

    return (
        <TextOverflowTooltip
            content={<span className="text-sm font-bold uppercase">{abbreviation || resolveTeamName(team.name)}</span>}
        >
            {(ref) => {
                return (
                    <SportsOutcomePriceButton
                        marketSlug={team.marketSlug}
                        outcomeIndex={team.outcomeIndex}
                        className={classNames(
                            'flex items-center justify-center gap-1 rounded-lg px-2 text-sm text-white',
                            team.color ? '' : 'bg-highlight',
                            className,
                        )}
                        style={team.color ? { backgroundColor: team.color } : undefined}
                    >
                        {abbreviation ? (
                            <span className="min-w-0 truncate font-medium opacity-80" ref={ref}>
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
