import { Loading } from '@dimensiondev/ui/Loading';
import { Suspense } from 'react';

import { NoSSR } from '#/components/NoSSR.js';
import { WorldCupTimeline } from '#/components/Prediction/WorldCupTimeline.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export const metadata = createSiteMetadata('/world-cup-feed');

export default function WorldCupFeedPage() {
    return (
        <NoSSR>
            <Suspense fallback={<Loading />}>
                <WorldCupTimeline />
            </Suspense>
        </NoSSR>
    );
}
