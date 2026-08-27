import { io } from 'next/cache.js';
import { Suspense } from 'react';

import { getWorldCupFeedPageData } from '#/app/[locale]/(normal)/(home)/(discover)/world-cup-feed/getWorldCupFeedPageData.js';
import { HomeFeedLoadError } from '#/components/HomeFeedLoadError.js';
import { WorldCupTimeline, WorldCupTimelineFallback } from '#/components/Prediction/WorldCupTimeline.js';
import { unstable_rethrow } from '#/esm/navigation/server.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export const metadata = createSiteMetadata('/world-cup-feed');
// The data-bearing fallback is part of the initial HTML, so this route
// deliberately blocks until its cached Seed is ready.
export const instant = false;
export const prefetch = 'partial';

export default async function WorldCupFeedPage() {
    await io();
    let initialFeedSeed;
    try {
        initialFeedSeed = await getWorldCupFeedPageData();
    } catch (error) {
        unstable_rethrow(error);
        return <HomeFeedLoadError />;
    }

    return (
        <Suspense fallback={<WorldCupTimelineFallback initialFeedSeed={initialFeedSeed} />}>
            <WorldCupTimeline initialFeedSeed={initialFeedSeed} />
        </Suspense>
    );
}
