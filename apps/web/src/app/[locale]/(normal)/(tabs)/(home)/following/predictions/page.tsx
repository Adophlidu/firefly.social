import { Suspense } from 'react';

import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { HomeTimelineScrollMemory } from '#/components/HomeTab/HomeTimelineScroll.js';
import { FollowingPredictionTimeline } from '#/components/Prediction/FollowingPredictionTimeline.js';

export default function FollowingBetsPage() {
    return (
        <>
            <HomeTimelineScrollMemory />
            <Suspense fallback={<FeedLoadingIndicator />}>
                <FollowingPredictionTimeline />
            </Suspense>
        </>
    );
}
