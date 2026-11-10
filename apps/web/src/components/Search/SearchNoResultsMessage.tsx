'use client';

import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

interface SearchNoResultsMessageProps {
    keyword: string;
    /** Replaces the default "Try searching for something else." line. */
    message?: ReactNode;
}

/** The text inside a search page's NoResultsFallback: "No results for …" plus a hint. */
export const SearchNoResultsMessage = memo(function SearchNoResultsMessage({
    keyword,
    message,
}: SearchNoResultsMessageProps) {
    return (
        <div className="mx-16">
            <div className="text-sm text-main">
                <Trans>No results for &quot;{keyword}&quot;</Trans>
            </div>
            <p className="mt-4 text-center text-sm text-second">
                {message || <Trans>Try searching for something else.</Trans>}
            </p>
        </div>
    );
});
