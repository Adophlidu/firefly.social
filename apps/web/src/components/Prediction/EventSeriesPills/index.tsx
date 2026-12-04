'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { EventTime } from '@dimensiondev/ui/EventTime';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, use, useEffect, useMemo, useRef } from 'react';

import {
    CurrentSeriesPills,
    seriesPillClassName,
} from '#/components/Prediction/EventSeriesPills/CurrentSeriesPills.js';
import { PastSeriesDropdown } from '#/components/Prediction/EventSeriesPills/PastSeriesDropdown.js';
import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { PredictionMarketBuyButtons } from '#/components/Prediction/PredictionMarketBuyButtons.js';
import { EventsPopover } from '#/components/Prediction/PredictionSeries/EventsPopover.js';
import { ToggleChartTypeButtons } from '#/components/Prediction/PredictionSeries/ToggleChartTypeButtons.js';
import { PLATFORMS_SUPPORTING_ORDER_BOOK } from '#/constants/bets.js';
import {
    filterAndSortOpenEvents,
    filterAndSortPastEvents,
} from '#/helpers/prediction/polymarket/eventSeriesPills/filterAndSortSeriesEvents.js';
import { formatSeriesEventTime } from '#/helpers/prediction/polymarket/eventSeriesPills/formatSeriesPillTime.js';
import { isPolymarketUpDownSlug } from '#/helpers/prediction/polymarket/eventSeriesPills/resolvePastMarketVariant.js';
import { selectCurrentPills } from '#/helpers/prediction/polymarket/eventSeriesPills/selectCurrentPills.js';
import {
    selectLiveSlugSet,
    shouldShowLiveOnPill,
} from '#/helpers/prediction/polymarket/eventSeriesPills/selectLiveSlugs.js';
import { selectMoreEvents } from '#/helpers/prediction/polymarket/eventSeriesPills/selectMoreEvents.js';
import { toSeriesEventForPills } from '#/helpers/prediction/polymarket/eventSeriesPills/toSeriesEventForPills.js';
import type { PastOutcome } from '#/helpers/prediction/polymarket/eventSeriesPills/types.js';
import { usePolymarketPastResults } from '#/hooks/prediction/usePolymarketPastResults.js';
import {
    usePolymarketSeriesEventsOpen,
    usePolymarketSeriesEventsPast,
} from '#/hooks/prediction/usePolymarketSeriesEvents.js';
import { useServerNow } from '#/hooks/prediction/useServerNow.js';
import type { BetsEventDataForUI } from '#/types/prediction.js';

export interface EventSeriesPillsProps {
    currentEvent: BetsEventDataForUI;
    series: { id: string; slug?: string };
    className?: string;
}

/**
 * Polymarket `EventSeriesPills` with PredictionSeries styling.
 * Hidden on crypto up/down series — use `shouldHidePolymarketSeriesPills` before mounting.
 */
export const EventSeriesPills = memo<EventSeriesPillsProps>(function EventSeriesPills({
    currentEvent,
    series,
    className,
}) {
    const { isActive } = use(PredictionContext);

    const currentSlug = currentEvent.slug ?? currentEvent.id;
    const currentLogic = useMemo(() => toSeriesEventForPills(currentEvent), [currentEvent]);

    const openQuery = usePolymarketSeriesEventsOpen(series.id, series.slug);
    const pastQuery = usePolymarketSeriesEventsPast(series.id, series.slug);

    const openUi = openQuery.data ?? EMPTY_LIST;
    const pastUi = pastQuery.data ?? EMPTY_LIST;

    const openLogic = useMemo(() => openUi.map(toSeriesEventForPills), [openUi]);
    const pastLogic = useMemo(() => pastUi.map(toSeriesEventForPills), [pastUi]);

    const uiBySlug = useMemo(() => {
        const map = new Map<string, BetsEventDataForUI>();
        for (const event of [...openUi, ...pastUi]) {
            if (event.slug) map.set(event.slug, event);
        }

        return map;
    }, [openUi, pastUi]);

    const sortedOpen = useMemo(() => filterAndSortOpenEvents(openLogic), [openLogic]);
    const sortedPast = useMemo(() => filterAndSortPastEvents(pastLogic), [pastLogic]);

    const serverNow = useServerNow(sortedOpen);

    const currentPillsLogic = useMemo(
        () => selectCurrentPills(sortedOpen, currentSlug, !!currentEvent.closed, serverNow),
        [currentEvent.closed, currentSlug, serverNow, sortedOpen],
    );

    const moreLogic = useMemo(
        () => selectMoreEvents(sortedOpen, currentSlug, currentPillsLogic, serverNow),
        [currentPillsLogic, currentSlug, serverNow, sortedOpen],
    );

    const liveSlugs = useMemo(() => selectLiveSlugSet(sortedOpen, serverNow), [serverNow, sortedOpen]);

    const pastSlugs = useMemo(() => sortedPast.map((e) => e.slug), [sortedPast]);
    const isUpDown = isPolymarketUpDownSlug(currentSlug);

    const allSeriesLogic = useMemo(() => [...sortedOpen, ...sortedPast], [sortedOpen, sortedPast]);

    const pastResultsQuery = usePolymarketPastResults(currentLogic, allSeriesLogic, {
        enabled: isUpDown && pastSlugs.length > 0,
        includeOutcomesBySlug: true,
        outcomesOnly: true,
        pastEventSlugs: pastSlugs,
    });

    const outcomesBySlug = useMemo(() => {
        const map = new Map<string, PastOutcome>();
        const fromApi = pastResultsQuery.data?.outcomesBySlug;
        if (fromApi) {
            for (const [slug, outcome] of Object.entries(fromApi)) {
                map.set(slug, outcome);
            }
        }

        for (const event of pastUi) {
            if (!event.slug || map.has(event.slug)) continue;
            const market = event.markets[0];
            if (!market?.resolvedOutcomeId) continue;
            const label = market.outcomes.find((o) => o.id === market.resolvedOutcomeId)?.label?.toLowerCase();
            if (label === 'up' || label === 'yes') map.set(event.slug, 'up');
            else if (label === 'down' || label === 'no') map.set(event.slug, 'down');
        }

        return map;
    }, [pastResultsQuery.data?.outcomesBySlug, pastUi]);

    const currentPillsUi = useMemo(() => {
        if (!currentPillsLogic?.length) return [];
        return currentPillsLogic.map((e) => uiBySlug.get(e.slug)).filter((e): e is BetsEventDataForUI => !!e);
    }, [currentPillsLogic, uiBySlug]);

    const moreUi = useMemo(() => {
        if (!moreLogic?.length) return [];
        return moreLogic.map((e) => uiBySlug.get(e.slug)).filter((e): e is BetsEventDataForUI => !!e);
    }, [moreLogic, uiBySlug]);

    const pastUiList = useMemo(() => {
        return sortedPast.map((e) => uiBySlug.get(e.slug)).filter((e): e is BetsEventDataForUI => !!e);
    }, [sortedPast, uiBySlug]);

    const scrollerRef = useRef<HTMLDivElement>(null);

    // Keep the selected pill visible when the row overflows; set scrollLeft so the page never scrolls.
    useEffect(() => {
        const scroller = scrollerRef.current;
        const selected = scroller?.querySelector<HTMLElement>('[aria-current="page"]');
        if (!scroller || !selected) return;
        const left = selected.offsetLeft - scroller.offsetLeft;
        if (left < scroller.scrollLeft || left + selected.offsetWidth > scroller.scrollLeft + scroller.clientWidth) {
            scroller.scrollLeft = left;
        }
    }, [currentSlug, currentPillsUi]);

    if (openQuery.isPending || pastQuery.isPending) return null;
    if (!sortedOpen.length && !sortedPast.length) return null;

    const showEnded = !!currentEvent.closed;
    const endedLabel = formatSeriesEventTime(currentLogic, { shouldShowTime: false });

    // Only crypto events get buttons here: everywhere else PredictionSingleChart already renders them
    // under the probability chart, and a second row would duplicate them (e.g. ITF tennis matches).
    const showBuyButtons =
        isActive &&
        !!currentEvent.cryptoData?.name &&
        currentEvent.markets.length === 1 &&
        PLATFORMS_SUPPORTING_ORDER_BOOK.includes(currentEvent.platform) &&
        !currentEvent.markets[0].isResolved &&
        !currentEvent.markets[0].isClosed;

    return (
        <div className={cn('mt-3', className)}>
            <div className="flex h-6 items-center justify-between gap-4 px-4">
                <span className="text-xs text-second">
                    <Trans>Resolution date</Trans>
                </span>
                <ToggleChartTypeButtons />
            </div>
            <div className="mt-2 flex items-center gap-2 px-4">
                <PastSeriesDropdown
                    eventSlug={currentSlug}
                    pastEvents={pastUiList}
                    pastLogic={sortedPast}
                    outcomesBySlug={outcomesBySlug}
                />
                {pastUiList.length ? <div className="h-4 w-px shrink-0 bg-secondaryLine" /> : null}
                <div ref={scrollerRef} className="no-scrollbar flex min-w-0 gap-2 overflow-x-auto">
                    {showEnded && endedLabel ? (
                        <ClickableButton className={seriesPillClassName(true)} aria-current="page">
                            <Trans>Ended: </Trans>
                            <EventTime event={currentEvent} onlyShowDate />
                        </ClickableButton>
                    ) : null}
                    <CurrentSeriesPills
                        events={currentPillsUi}
                        eventSlug={currentSlug}
                        shouldShowLive={(slug) => shouldShowLiveOnPill(slug, currentSlug, liveSlugs)}
                    />
                </div>
                {moreUi.length ? (
                    <EventsPopover
                        eventSlug={currentSlug}
                        events={moreUi}
                        title={<Trans>Upcoming markets</Trans>}
                        buttonLabel={t`More dates`}
                    >
                        <div className="flex items-center gap-1.5 text-main">
                            <CalendarIcon className="size-3.5 shrink-0 text-second" />
                            <span className="shrink-0 whitespace-nowrap text-xs font-bold">+{moreUi.length}</span>
                            <ChevronDownIcon className="size-[7px] shrink-0" />
                        </div>
                    </EventsPopover>
                ) : null}
            </div>
            {showBuyButtons ? (
                <PredictionMarketBuyButtons
                    className="mt-6 px-4"
                    platform={currentEvent.platform}
                    market={currentEvent.markets[0]}
                    size="large"
                    showPrice
                    autoRefreshPrice
                    source="Market Detail page"
                />
            ) : null}
        </div>
    );
});
