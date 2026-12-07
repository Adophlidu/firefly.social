import { Suspense } from 'react';

import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { HomeTimelineScrollMemory } from '#/components/HomeTab/HomeTimelineScroll.js';
import { DiscoverTransactions } from '#/components/Transactions/DiscoverTransactions.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export const metadata = createSiteMetadata('/trades');

export default function DiscoverTradesPage() {
    return (
        <>
            <HomeTimelineScrollMemory />
            <Suspense fallback={<FeedLoadingIndicator />}>
                <DiscoverTransactions />
            </Suspense>
        </>
    );
}
