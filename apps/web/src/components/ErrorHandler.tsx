'use client';

import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { AuthenticationError } from '@dimensiondev/utils/error';
import { Trans } from '@lingui/react/macro';
import { useQueryErrorResetBoundary } from '@tanstack/react-query';

import { FetchError } from '#/constants/error.js';
import { getErrorMessageFromFetchError } from '#/helpers/getErrorMessageFromFetchError.js';

interface ErrorHandlerProps {
    error: Error;
    reset: () => void;
    className?: string;
}

export function ErrorHandler({ error, reset, className }: ErrorHandlerProps) {
    const queryErrorResetBoundary = useQueryErrorResetBoundary();
    // Retry already covers a generic failure. A description is only for a specific reason.
    const description =
        error instanceof FetchError ? (
            getErrorMessageFromFetchError(error)
        ) : error instanceof AuthenticationError ? (
            <Trans>Sign in and try again.</Trans>
        ) : undefined;

    return (
        <LoadErrorFallback
            className={className}
            description={description}
            onRetry={() => {
                // A suspense query keeps its error in the cache and rethrows it on remount without refetching,
                // so a bare reset() shows this fallback again with no request. Resetting the query boundary
                // first lets the remounted query fetch again.
                queryErrorResetBoundary.reset();
                reset();
            }}
        />
    );
}
