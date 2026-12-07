import { notFound } from 'next/navigation.js';

import { HomeTimelineScrollMemory } from '#/components/HomeTab/HomeTimelineScroll.js';
import { DiscoverTakes } from '#/components/Takes/DiscoverTakes.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export const metadata = createSiteMetadata('/takes');

export default function DiscoverTakesPage() {
    if (!FEATURE_FLAGS.takes) notFound();
    return (
        <>
            <HomeTimelineScrollMemory />
            <DiscoverTakes />
        </>
    );
}
