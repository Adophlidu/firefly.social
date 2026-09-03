'use client';

import type { Locale } from '@dimensiondev/enums';
import { useQuery } from '@tanstack/react-query';
import { memo, useMemo } from 'react';

import { PredictionBaseInfoTabContent } from '#/components/Prediction/PredictionBaseInfoTabContent.js';
import { PredictionBaseInfoTabs } from '#/components/Prediction/PredictionBaseInfoTabs.js';
import { PredictionContextProvider } from '#/components/Prediction/PredictionContext.js';
import { PredictionEventWalletContextSetter } from '#/components/Prediction/PredictionEventWalletContextSetter.js';
import { PredictionMarketsAccountTab } from '#/components/Prediction/PredictionMarketsAccountTab/index.js';
import { SportMarketsSection } from '#/components/Prediction/Sport/SportMarketsSection.js';
import { SportPriceChart } from '#/components/Prediction/Sport/SportPriceChart.js';
import { SportTeamDataDisplay } from '#/components/Prediction/Sport/SportTeamDataDisplay.js';
import {
    applySportEventLivePrices,
    collectSportEventMarketAssetIds,
    resolveOrderBookSeedPrices,
} from '#/helpers/prediction/sportEventLivePrices.js';
import { useLiveSportEventDetail } from '#/hooks/prediction/useLiveSportEventDetail.js';
import { useLiveMarketPricesByAssetId } from '#/hooks/prediction/useLiveSportsMarketPrices.js';
import { getPolymarketOrderBooks } from '#/providers/firefly/prediction/getPolymarketOrderBook.js';
import type { BetsEventDataForUI } from '#/types/prediction.js';

interface SportEventDetailContentProps {
    event: BetsEventDataForUI;
    locale?: Locale;
}

export const SportEventDetailContent = memo(function SportEventDetailContent({
    event,
    locale,
}: SportEventDetailContentProps) {
    const eventSlug = event.slug || event.id;

    // Overlay fresh scores/period/penalty data on top of the SSR value while the match is live.
    const liveSportData = useLiveSportEventDetail(event.sportData, event.slug || event.id, locale);
    const sportData = liveSportData;
    const showResolution = event.markets.length === 1 && !!event.markets[0]?.statusList?.length;

    // Live buy-button prices: one WS subscription over every tradable outcome on the page
    // (all market groups, pre-match included), seeded once by a CLOB book fetch until the
    // first price_change arrives — the same bootstrap pattern as the wallet bet sheet.
    const liveAssetIds = useMemo(() => collectSportEventMarketAssetIds(event.markets), [event.markets]);
    const livePrices = useLiveMarketPricesByAssetId(liveAssetIds);
    const { data: seedBooks } = useQuery({
        queryKey: ['prediction', 'sport-event-live-books', eventSlug],
        enabled: liveAssetIds.length > 0,
        staleTime: Number.POSITIVE_INFINITY,
        retry: false,
        queryFn: ({ signal }) => getPolymarketOrderBooks(liveAssetIds, signal),
    });
    const seedPrices = useMemo(() => resolveOrderBookSeedPrices(seedBooks), [seedBooks]);

    const mergedEvent = useMemo(() => {
        const withSportData = sportData && sportData !== event.sportData ? { ...event, sportData } : event;
        return applySportEventLivePrices(withSportData, livePrices, seedPrices);
    }, [event, sportData, livePrices, seedPrices]);

    if (!sportData) return null;

    return (
        <PredictionContextProvider event={mergedEvent} locale={locale}>
            <SportTeamDataDisplay sportData={sportData} event={mergedEvent} />
            <SportPriceChart event={mergedEvent} />
            <PredictionMarketsAccountTab
                eventSlug={eventSlug}
                platform={event.platform}
                marketsContent={<SportMarketsSection event={mergedEvent} sportData={sportData} />}
            />
            <PredictionBaseInfoTabs showResolution={showResolution} eventSlug={eventSlug} />
            <PredictionBaseInfoTabContent
                showResolution={showResolution}
                platform={event.platform}
                eventSlug={eventSlug}
                eventTitle={event.title}
            />
            <PredictionBaseInfoTabContent
                showResolution={showResolution}
                platform={event.platform}
                eventSlug={eventSlug}
                eventTitle={event.title}
            />
            {/* Context-driven — reads the live-price-overlaid mergedEvent from the provider, so the
                FW-8151 leading-market pick matches what the page's buy buttons render. */}
            <PredictionEventWalletContextSetter />
        </PredictionContextProvider>
    );
});
