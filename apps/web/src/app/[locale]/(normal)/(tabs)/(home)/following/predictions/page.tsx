import { Suspense } from 'react';

import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { FollowingPredictionTimeline } from '#/components/Prediction/FollowingPredictionTimeline.js';

export default function FollowingBetsPage() {
    return (
        <Suspense fallback={<FeedLoadingIndicator />}>
            <FollowingPredictionTimeline />
        </Suspense>
    );
}
