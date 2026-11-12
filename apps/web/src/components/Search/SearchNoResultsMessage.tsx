'use client';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

interface SearchNoResultsMessageProps {
    keyword: string;
}

/**
 * The message of a search page's NoResultsFallback: "No results for …". Before anything has been
 * typed it says what can be searched instead of `No results for ""` (#11829 M15).
 */
export const SearchNoResultsMessage = memo(function SearchNoResultsMessage({ keyword }: SearchNoResultsMessageProps) {
    if (!keyword.trim()) {
        return (
            <Trans>
                Search <strong>posts</strong>, <strong>users</strong>, <strong>predictions</strong> and{' '}
                <strong>tokens</strong> by keyword or link
            </Trans>
        );
    }
    return <Trans>No results for &quot;{keyword}&quot;</Trans>;
});

/** The description of a search page's NoResultsFallback; none before anything has been typed. */
export const SearchNoResultsDescription = memo(function SearchNoResultsDescription({
    keyword,
}: SearchNoResultsMessageProps) {
    if (!keyword.trim()) return null;
    return <Trans>Try searching for something else.</Trans>;
});
