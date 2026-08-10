import { Loading } from '@dimensiondev/ui/Loading';
import { Suspense } from 'react';

import { NoSSR } from '#/components/NoSSR.js';
import { FollowingPredictionTimeline } from '#/components/Prediction/FollowingPredictionTimeline.js';

export default function FollowingBetsPage() {
    return (
        <NoSSR>
            <Suspense fallback={<Loading />}>
                <FollowingPredictionTimeline />
            </Suspense>
        </NoSSR>
    );
}
