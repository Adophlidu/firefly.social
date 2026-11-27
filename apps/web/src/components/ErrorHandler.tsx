'use client';

import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { AuthenticationError } from '@dimensiondev/utils/error';
import { Trans } from '@lingui/react/macro';

import { FetchError } from '#/constants/error.js';
import { getErrorMessageFromFetchError } from '#/helpers/getErrorMessageFromFetchError.js';

interface ErrorHandlerProps {
    error: Error;
    reset: () => void;
    className?: string;
}

export function ErrorHandler({ error, reset, className }: ErrorHandlerProps) {
    return (
        <LoadErrorFallback
            className={className}
            description={
                error instanceof FetchError ? (
                    getErrorMessageFromFetchError(error)
                ) : error instanceof AuthenticationError ? (
                    <Trans>Sign in and try again.</Trans>
                ) : (
                    <Trans>Please try again.</Trans>
                )
            }
            onRetry={reset}
        />
    );
}
