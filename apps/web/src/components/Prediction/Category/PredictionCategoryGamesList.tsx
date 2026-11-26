'use client';

import '@dimensiondev/ui/FootballLoading.css';

import { Source } from '@dimensiondev/enums';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { FootballLoading } from '@dimensiondev/ui/FootballLoading';
import { Loading } from '@dimensiondev/ui/Loading';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, useMemo, useState } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { PredictionSportsCell } from '#/components/Prediction/Category/PredictionSportsCell.js';
import { FIFA_SLUG } from '#/constants/bets.js';
import { ESPORTS_PRIMARY_SLUG, SPORTS_PRIMARY_SLUG } from '#/helpers/prediction/category/constants.js';
import { formatPolymarketSportsEventForUI } from '#/helpers/prediction/category/formatPolymarketSportsEventForUI.js';
import {
    groupLiveSportsListForDisplay,
    groupSportsEventsForDisplay,
    type LiveSportsListDisplay,
    type SportsEventDisplaySection,
} from '#/helpers/prediction/category/groupSportsEventsForDisplay.js';
import { excludeEsportEvents } from '#/helpers/prediction/category/isEsportSportsEvent.js';
import { isSportsLiveCategoryContext } from '#/helpers/prediction/category/isSportsLiveCategoryContext.js';
import {
    parseLiveSportsListRequest,
    parseSportsListRequest,
} from '#/helpers/prediction/category/parseCategoryRouteParams.js';
import type { CategorySlugContext } from '#/helpers/prediction/category/resolveCategorySlugContext.js';
import { sportsListHasTiedScore } from '#/helpers/prediction/category/sportsListHasTiedScore.js';
import { applySportsMarketPriceOverrides } from '#/helpers/prediction/category/sportsMarketLivePrices.js';
import { enrichSportsEventWithFifa } from '#/helpers/prediction/fifaMatchResults.js';
import { FIFA_LIVE_REFETCH_INTERVAL_MS, useFifaMatchResults } from '#/hooks/prediction/useFifaMatchResults.js';
import { useLiveSportsMarketPrices } from '#/hooks/prediction/useLiveSportsMarketPrices.js';
import { useFireflyAccountId } from '#/hooks/useFireflyAccountId.js';
import { useLocale } from '#/hooks/useLocale.js';
import { getSportsEventList } from '#/providers/firefly/prediction/getSportsEventList.js';
import type {
    FifaMatchResultData,
    PolymarketSportsEvent,
    PolymarketSportsListResponse,
} from '#/providers/types/Firefly.js';

interface Props {
    context: CategorySlugContext;
}

/** Refresh the games list every ~10s while live matches are present. */
const LIVE_GAMES_REFETCH_INTERVAL_MS = 10_000;

/** Overlay FIFA match-results (penalty shootout + fresher scores) onto every list bucket. */
function enrichSportsListWithFifa(
    response: PolymarketSportsListResponse,
    fifa: Map<string, FifaMatchResultData> | undefined,
): PolymarketSportsListResponse {
    if (!fifa?.size) return response;
    const enrichBucket = (events: PolymarketSportsEvent[]) =>
        events.map((event) => enrichSportsEventWithFifa(event, fifa.get(event.slug)));
    return {
        ...response,
        live: enrichBucket(response.live),
        today: enrichBucket(response.today),
        tomorrow: enrichBucket(response.tomorrow),
        afterTomorrow: enrichBucket(response.afterTomorrow),
        afterThreeDays: response.afterThreeDays ? enrichBucket(response.afterThreeDays) : undefined,
        closed: enrichBucket(response.closed),
    };
}

const fetchNextPage = () => Promise.resolve();

type GamesListRow =
    | { kind: 'heading'; id: string; title: string; level: 'time' | 'section' | 'sport' }
    | { kind: 'event'; id: string; event: PolymarketSportsEvent }
    | { kind: 'finished'; id: 'finished' };

interface GamesListItemContext {
    liveMarketPrices: Record<string, string>;
    onToggleFinished: () => void;
    showFinishedClosed: boolean;
}

function getGamesListItemContent(_index: number, row: GamesListRow, context: GamesListItemContext) {
    if (row.kind === 'finished') {
        return (
            <div className="flex justify-center p-4">
                <button
                    type="button"
                    className="mx-auto flex h-9 items-center justify-center gap-2 rounded-[20px] bg-bg px-6 py-2 text-sm font-semibold text-main"
                    onClick={context.onToggleFinished}
                >
                    <Trans>View Finished</Trans>
                    <ChevronDownIcon
                        width={14}
                        height={14}
                        className={cn('shrink-0 transition-transform', context.showFinishedClosed ? 'rotate-180' : '')}
                    />
                </button>
            </div>
        );
    }
    if (row.kind === 'heading') {
        if (row.level === 'sport') {
            return <h3 className="px-4 pb-3 text-sm font-bold text-main">{row.title}</h3>;
        }
        return (
            <h2 className={cn('px-4 pb-3 font-black text-main', row.level === 'time' ? 'text-2xl' : 'text-base')}>
                {row.title}
            </h2>
        );
    }
    const model = formatPolymarketSportsEventForUI(row.event);
    if (!model) return null;
    return (
        <div className="px-4 pb-3">
            <PredictionSportsCell model={applySportsMarketPriceOverrides(model, context.liveMarketPrices)} />
        </div>
    );
}

function buildGamesListRows({
    closedEvents,
    isLiveCategory,
    liveDisplay,
    sections,
    showFinishedClosed,
}: {
    closedEvents: PolymarketSportsEvent[];
    isLiveCategory: boolean;
    liveDisplay: LiveSportsListDisplay | null;
    sections: SportsEventDisplaySection[];
    showFinishedClosed: boolean;
}): GamesListRow[] {
    if (isLiveCategory && liveDisplay) {
        return liveDisplay.timeSections
            .filter((timeSection) => timeSection.sportSections.length > 0)
            .flatMap((timeSection) => [
                { kind: 'heading' as const, id: timeSection.id, title: timeSection.title, level: 'time' as const },
                ...timeSection.sportSections.flatMap((sportSection) => {
                    const sectionKey = `${timeSection.id}-${sportSection.id}`;
                    return [
                        {
                            kind: 'heading' as const,
                            id: sectionKey,
                            title: sportSection.title,
                            level: 'sport' as const,
                        },
                        ...sportSection.events.map(
                            (event): GamesListRow => ({
                                kind: 'event',
                                id: `${sectionKey}-${event.id}`,
                                event,
                            }),
                        ),
                    ];
                }),
            ]);
    }

    const rows: GamesListRow[] = sections.flatMap((section) => [
        { kind: 'heading', id: section.id, title: section.title, level: 'section' },
        ...section.events.map(
            (event): GamesListRow => ({
                kind: 'event',
                id: `${section.id}-${event.id}`,
                event,
            }),
        ),
    ]);
    if (closedEvents.length === 0) return rows;

    rows.push({ kind: 'finished', id: 'finished' });
    if (showFinishedClosed) {
        for (const event of closedEvents) {
            rows.push({ kind: 'event', id: `closed-${event.id}`, event });
        }
    }
    return rows;
}

export const PredictionCategoryGamesList = memo<Props>(function PredictionCategoryGamesList({ context }) {
    const isLiveCategory = isSportsLiveCategoryContext(context);
    const isSportsPrimary = context.primaryItem.slug === SPORTS_PRIMARY_SLUG;
    const isEsportPrimary = context.primaryItem.slug === ESPORTS_PRIMARY_SLUG;
    const sportsRequest = useMemo(
        () => (isLiveCategory ? parseLiveSportsListRequest(context) : parseSportsListRequest(context)),
        [context, isLiveCategory],
    );
    const [showFinishedClosed, setShowFinishedClosed] = useState(false);
    const locale = useLocale();
    const fireflyAccountId = useFireflyAccountId();

    const { data, isPending, isError, refetch } = useQuery({
        queryKey: ['prediction', 'category', 'sports-list', sportsRequest, locale, fireflyAccountId],
        queryFn: () =>
            getSportsEventList({
                ...sportsRequest,
                locale,
            }),
        refetchInterval: (query) =>
            query.state.data && query.state.data.live.length > 0 ? LIVE_GAMES_REFETCH_INTERVAL_MS : false,
    });

    const isFifa = context.secondaryItem?.slug === FIFA_SLUG;

    // FIFA feed: penalty-shootout dots + fresher live scores. Fetch only when a match is live or level
    // (a level score is the only time a shootout exists); poll every 5s only while live matches exist.
    const fifaMatchResults = useFifaMatchResults({
        enabled: !!data?.live.length || sportsListHasTiedScore(data),
        refetchInterval: data?.live.length ? FIFA_LIVE_REFETCH_INTERVAL_MS : false,
    });

    // Strip esports (Sports `live` still returns them) then overlay FIFA penalty/score data.
    const displayData = useMemo(() => {
        if (!data) return data;
        const withoutEsports = isSportsPrimary ? excludeEsportEvents(data) : data;
        return enrichSportsListWithFifa(withoutEsports, fifaMatchResults);
    }, [data, isSportsPrimary, fifaMatchResults]);

    const liveDisplay = useMemo(() => {
        if (!displayData || !isLiveCategory) return null;
        return groupLiveSportsListForDisplay(displayData, { esport: isEsportPrimary });
    }, [displayData, isLiveCategory, isEsportPrimary]);

    const { sections, closedEvents } = useMemo(() => {
        if (!displayData || isLiveCategory) {
            return { sections: [], closedEvents: [] };
        }
        return groupSportsEventsForDisplay(displayData);
    }, [displayData, isLiveCategory]);

    const liveEventsForPrices = useMemo(() => {
        if (isLiveCategory && liveDisplay) {
            return liveDisplay.timeSections.flatMap((timeSection) =>
                timeSection.sportSections.flatMap((sportSection) => sportSection.events),
            );
        }
        return sections.flatMap((section) => section.events);
    }, [isLiveCategory, liveDisplay, sections]);

    const liveMarketPrices = useLiveSportsMarketPrices(liveEventsForPrices);

    const rows = useMemo(() => {
        if (isPending || isError) return [];
        return buildGamesListRows({
            closedEvents,
            isLiveCategory,
            liveDisplay,
            sections,
            showFinishedClosed,
        });
    }, [closedEvents, isError, isLiveCategory, isPending, liveDisplay, sections, showFinishedClosed]);

    const listKey = `prediction-category-games:${context.primaryItem.slug}:${context.activeItem.slug}:${locale}`;

    return (
        <ListInPage
            source={Source.Prediction}
            className="pb-8"
            queryResult={{
                data: rows,
                fetchNextPage,
                hasNextPage: false,
                isError,
                isFetching: isPending,
                isFetchingNextPage: false,
                refetch,
            }}
            loadingFallback={
                <div className="flex justify-center py-12">{isFifa ? <FootballLoading /> : <Loading />}</div>
            }
            NoResultsFallbackProps={{
                message: <Trans>No predictions found</Trans>,
            }}
            VirtualListProps={{
                listKey,
                computeItemKey: (_index, row) => row.id,
                context: {
                    liveMarketPrices,
                    showFinishedClosed,
                    onToggleFinished: () => setShowFinishedClosed((previous) => !previous),
                },
                itemContent: getGamesListItemContent,
            }}
        />
    );
});
