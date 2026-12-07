import { msg } from '@lingui/core/macro';
import { Suspense } from 'react';

import { TimelineInlineCompose } from '#/components/Compose/TimelineInlineCompose.js';
import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { HomeAccessReadyBoundary } from '#/components/HomeAccessReadyBoundary.js';
import { HomeTimelineScrollMemory } from '#/components/HomeTab/HomeTimelineScroll.js';
import { FollowingPosts } from '#/components/Posts/FollowingPosts.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata('/following/posts', {
        title: await createPageTitleSSR(msg`Following`),
    });
}

function FollowingPostsContent() {
    return (
        <HomeAccessReadyBoundary>
            <FollowingPosts />
        </HomeAccessReadyBoundary>
    );
}

export default function Posts() {
    return (
        <>
            <HomeTimelineScrollMemory />
            <TimelineInlineCompose />
            <Suspense fallback={<FeedLoadingIndicator />}>
                <FollowingPostsContent />
            </Suspense>
        </>
    );
}
