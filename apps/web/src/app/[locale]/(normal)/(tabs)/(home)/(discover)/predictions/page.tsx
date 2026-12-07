import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { unstable_rethrow } from 'next/navigation.js';
import { Suspense } from 'react';

import { getDiscoverPredictionPageData } from '#/app/[locale]/(normal)/(tabs)/(home)/(discover)/predictions/getDiscoverPredictionPageData.js';
import { HomeTimelineScrollMemory } from '#/components/HomeTab/HomeTimelineScroll.js';
import {
    DiscoverPredictionTimeline,
    DiscoverPredictionTimelineFallback,
} from '#/components/Prediction/DiscoverPredictionTimeline.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { resolveLocale } from '#/helpers/resolveLocale.js';

export const metadata = createSiteMetadata('/predictions');
// The data-bearing fallback is part of the initial HTML, so this route
// deliberately blocks until its cached Seed is ready.
export const instant = false;
export const prefetch = 'partial';

export default async function DiscoverBets({ params }: { params: Promise<{ locale: string }> }) {
    const { locale: localeParam } = await params;
    const locale = resolveLocale(localeParam);
    let initialFeedSeed;
    try {
        initialFeedSeed = await getDiscoverPredictionPageData(locale);
    } catch (error) {
        unstable_rethrow(error);
        return <NoResultsFallback message={<Trans>No predictions yet</Trans>} />;
    }

    return (
        <>
            <HomeTimelineScrollMemory />
            <Suspense fallback={<DiscoverPredictionTimelineFallback initialFeedSeed={initialFeedSeed} />}>
                <DiscoverPredictionTimeline initialFeedSeed={initialFeedSeed} />
            </Suspense>
        </>
    );
}
