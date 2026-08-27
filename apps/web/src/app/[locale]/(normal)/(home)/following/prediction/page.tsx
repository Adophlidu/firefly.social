import { Suspense } from 'react';

import { FollowingFeedSkeleton } from '#/components/FollowingFeedSkeleton.js';
import { FollowingPredictionTimeline } from '#/components/Prediction/FollowingPredictionTimeline.js';

export default function FollowingBetsPage() {
    return (
        <Suspense fallback={<FollowingFeedSkeleton />}>
            <FollowingPredictionTimeline />
        </Suspense>
    );
}
