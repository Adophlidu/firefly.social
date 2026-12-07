import { Suspense } from 'react';

import { FollowingActivities } from '#/components/Activities/FollowingActivities.js';
import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { HomeTimelineScrollMemory } from '#/components/HomeTab/HomeTimelineScroll.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export const metadata = createSiteMetadata('/following/activities');

export default function Activities() {
    return (
        <>
            <HomeTimelineScrollMemory />
            <Suspense fallback={<FeedLoadingIndicator />}>
                <FollowingActivities />
            </Suspense>
        </>
    );
}
