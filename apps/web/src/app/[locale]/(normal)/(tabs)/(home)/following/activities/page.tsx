import { Suspense } from 'react';

import { FollowingActivities } from '#/components/Activities/FollowingActivities.js';
import { FollowingFeedSkeleton } from '#/components/FollowingFeedSkeleton.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export const metadata = createSiteMetadata('/following/activities');

export default function Activities() {
    return (
        <Suspense fallback={<FollowingFeedSkeleton />}>
            <FollowingActivities />
        </Suspense>
    );
}
