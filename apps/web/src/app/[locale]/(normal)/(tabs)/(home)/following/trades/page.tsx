import { Suspense } from 'react';

import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { HomeTimelineScrollMemory } from '#/components/HomeTab/HomeTimelineScroll.js';
import { FollowingTransactions } from '#/components/Transactions/FollowingTransactions.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export const metadata = createSiteMetadata('/following/trades');

export default function TransactionsPage() {
    return (
        <>
            <HomeTimelineScrollMemory />
            <Suspense fallback={<FeedLoadingIndicator />}>
                <FollowingTransactions />
            </Suspense>
        </>
    );
}
