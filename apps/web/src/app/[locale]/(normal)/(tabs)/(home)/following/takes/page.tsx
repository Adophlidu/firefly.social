import { msg } from '@lingui/core/macro';
import { notFound } from 'next/navigation.js';

import { HomeTimelineScrollMemory } from '#/components/HomeTab/HomeTimelineScroll.js';
import { FollowingTakes } from '#/components/Takes/FollowingTakes.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata('/following/takes', {
        title: await createPageTitleSSR(msg`Following`),
    });
}

export default function FollowingTakesPage() {
    if (!FEATURE_FLAGS.takes) notFound();
    return (
        <>
            <HomeTimelineScrollMemory />
            <FollowingTakes />
        </>
    );
}
