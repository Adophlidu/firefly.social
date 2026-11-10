'use client';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

interface SearchNoResultsMessageProps {
    keyword: string;
}

/** The message of a search page's NoResultsFallback: "No results for …". */
export const SearchNoResultsMessage = memo(function SearchNoResultsMessage({ keyword }: SearchNoResultsMessageProps) {
    return <Trans>No results for &quot;{keyword}&quot;</Trans>;
});

/** The description of a search page's NoResultsFallback. */
export const SearchNoResultsDescription = memo(function SearchNoResultsDescription() {
    return <Trans>Try searching for something else.</Trans>;
});
