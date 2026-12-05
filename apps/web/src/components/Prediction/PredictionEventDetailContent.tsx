import { EMPTY_LIST } from '@dimensiondev/constants';
import { PredictionPlatform } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { Trans } from '@lingui/react/macro';
import { notFound } from 'next/navigation.js';

import { ActivityCampaignEntry } from '#/components/Activity/ActivityCampaignEntry.js';
import { DetailHeader } from '#/components/DetailHeader.js';
import { EventSeriesPills } from '#/components/Prediction/EventSeriesPills/index.js';
import { PolymarketEventTracker } from '#/components/Prediction/PolymarketEventTracker.js';
import { PredictionBaseInfoTabContent } from '#/components/Prediction/PredictionBaseInfoTabContent.js';
import { PredictionBaseInfoTabs } from '#/components/Prediction/PredictionBaseInfoTabs.js';
import { PredictionBookmarkButton } from '#/components/Prediction/PredictionBookmarkButton.js';
import { PredictionContextProvider } from '#/components/Prediction/PredictionContext.js';
import { PredictionEventAskChatButton } from '#/components/Prediction/PredictionEventAskChatButton.js';
import { PredictionEventOverview } from '#/components/Prediction/PredictionEventOverview.js';
import { PredictionEventShareButton } from '#/components/Prediction/PredictionEventShareButton.js';
import { PredictionEventWalletContextSetter } from '#/components/Prediction/PredictionEventWalletContextSetter.js';
import { PredictionMarketsAccountTab } from '#/components/Prediction/PredictionMarketsAccountTab/index.js';
import { PredictionSingleChart } from '#/components/Prediction/PredictionSingleChart/index.js';
import { SportEventDetailContent } from '#/components/Prediction/Sport/SportEventDetailContent.js';
import { SportEventPageTitle } from '#/components/Prediction/Sport/SportEventPageTitle.js';
import { SuperfortuneEntry } from '#/components/Prediction/Superfortune/SuperfortuneEntry.js';
import { resolveActivityIframeSrc } from '#/helpers/normalizeActivityUrl.js';
import { shouldShowSuperfortuneEntry } from '#/helpers/prediction/superfortune.js';
import { resolveLocale } from '#/helpers/resolveLocale.js';
import { setupLocaleFromParams } from '#/i18n/static.js';
import { getEventDetail } from '#/providers/firefly/prediction/getEventDetail.js';
import type { BetsEventDataForUI } from '#/types/prediction.js';

interface PredictionEventDetailContentProps {
    id: string;
    isMutil: boolean;
    locale: string;
    platform: PredictionPlatform;
    event?: BetsEventDataForUI;
}

export async function PredictionEventDetailContent({
    event: initialEvent,
    id,
    isMutil,
    locale,
    platform,
}: PredictionEventDetailContentProps) {
    setupLocaleFromParams(locale); // Ensure i18n is set for <Trans> in this server component
    const resolvedLocale = resolveLocale(locale);
    const event =
        initialEvent ?? (await runInSafeAsync(() => getEventDetail(platform, { id, isMutil, locale: resolvedLocale })));
    if (!event) notFound();

    const markets = event.markets || EMPTY_LIST;
    const showResolution = markets.length === 1 && !!markets[0]?.statusList?.length;
    const eventSlug = id || event.id;
    const eventTitle = event.title;
    const series = event.series?.[0];
    const activityIframeSrc = resolveActivityIframeSrc({ iframe: event.activityIframe });
    const sportPageTitle = event.sportData ? (
        <SportEventPageTitle
            homeName={event.sportData.homeTeam.name}
            homeAbbreviation={event.sportData.homeTeam.abbreviation}
            awayName={event.sportData.awayTeam.name}
            awayAbbreviation={event.sportData.awayTeam.abbreviation}
        />
    ) : null;

    return (
        <div className="pb-20">
            <PolymarketEventTracker platform={platform} eventSlug={id} tags={event.tags} />
            <DetailHeader
                title={sportPageTitle || <Trans>Event detail</Trans>}
                actions={
                    <>
                        {/* Ask Firefly AI leads every header action group. */}
                        <PredictionEventAskChatButton platform={platform} eventId={eventSlug} isMulti={isMutil} />
                        {shouldShowSuperfortuneEntry(event) ? (
                            <SuperfortuneEntry matchKey={eventSlug} locale={resolvedLocale} />
                        ) : null}
                        {platform === PredictionPlatform.Polymarket ? (
                            <PredictionBookmarkButton
                                eventId={event.id}
                                eventSlug={eventSlug}
                                bookmarked={event.has_bookmarked}
                                queryStatus
                                size="lg"
                                className="text-main"
                            />
                        ) : null}
                        <PredictionEventShareButton platform={platform} eventId={eventSlug} isMulti={isMutil} />
                    </>
                }
            />
            {activityIframeSrc ? <ActivityCampaignEntry src={activityIframeSrc} /> : null}
            {event.sportData ? (
                <SportEventDetailContent event={event} locale={resolvedLocale} />
            ) : (
                <PredictionContextProvider event={event} locale={resolvedLocale}>
                    {/* Context-driven — uses the react-query-refreshed event from the provider. */}
                    <PredictionEventWalletContextSetter />
                    <PredictionEventOverview />
                    <PredictionSingleChart />
                    {series?.recurrence ? <EventSeriesPills currentEvent={event} series={series} /> : null}
                    <PredictionMarketsAccountTab eventSlug={id} platform={platform} />
                    <PredictionBaseInfoTabs showResolution={showResolution} eventSlug={eventSlug} />
                    <PredictionBaseInfoTabContent
                        showResolution={showResolution}
                        platform={platform}
                        eventSlug={eventSlug}
                        eventTitle={eventTitle}
                    />
                </PredictionContextProvider>
            )}
        </div>
    );
}
