'use client';

import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

interface LoadMoreFallbackProps {
    fetchNextPage: () => Promise<unknown>;
}

/** `ListInPage`'s `loadMoreFallback`: the loaded pages show nothing yet, but more pages remain. */
export const LoadMoreFallback = memo(function LoadMoreFallback({ fetchNextPage }: LoadMoreFallbackProps) {
    return (
        <div className="flex justify-center py-12">
            <ActionButton variant="secondary" className="w-auto flex-none" onClick={() => void fetchNextPage()}>
                <Trans>Load more</Trans>
            </ActionButton>
        </div>
    );
});
