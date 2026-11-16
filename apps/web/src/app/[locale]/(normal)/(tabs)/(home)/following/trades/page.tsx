import { Suspense } from 'react';

import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { FollowingTransactions } from '#/components/Transactions/FollowingTransactions.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export const metadata = createSiteMetadata('/following/trades');

export default function TransactionsPage() {
    return (
        <Suspense fallback={<FeedLoadingIndicator />}>
            <FollowingTransactions />
        </Suspense>
    );
}
