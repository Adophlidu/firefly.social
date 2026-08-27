import { io } from 'next/cache.js';
import { Suspense } from 'react';

import { getDiscoverPredictionPageData } from '#/app/[locale]/(normal)/(home)/(discover)/prediction/getDiscoverPredictionPageData.js';
import { HomeFeedLoadError } from '#/components/HomeFeedLoadError.js';
import {
    DiscoverPredictionTimeline,
    DiscoverPredictionTimelineFallback,
} from '#/components/Prediction/DiscoverPredictionTimeline.js';
import { unstable_rethrow } from '#/esm/navigation/server.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { resolveLocale } from '#/helpers/resolveLocale.js';

export const metadata = createSiteMetadata('/prediction');
// The data-bearing fallback is part of the initial HTML, so this route
// deliberately blocks until its cached Seed is ready.
export const instant = false;
export const prefetch = 'partial';

export default async function DiscoverBets({ params }: { params: Promise<{ locale: string }> }) {
    await io();
    const { locale: localeParam } = await params;
    const locale = resolveLocale(localeParam);
    let initialFeedSeed;
    try {
        initialFeedSeed = await getDiscoverPredictionPageData(locale);
    } catch (error) {
        unstable_rethrow(error);
        return <HomeFeedLoadError />;
    }

    return (
        <Suspense fallback={<DiscoverPredictionTimelineFallback initialFeedSeed={initialFeedSeed} />}>
            <DiscoverPredictionTimeline initialFeedSeed={initialFeedSeed} />
        </Suspense>
    );
}
