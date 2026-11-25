'use client';

import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { cn } from '@dimensiondev/utils/cn';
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
            fill
            className={cn('h-screen break-all px-4', className)}
            message={
                error instanceof FetchError ? (
                    getErrorMessageFromFetchError(error)
                ) : error instanceof AuthenticationError ? (
                    <Trans>Unauthorized. Please check your login.</Trans>
                ) : (
                    <Trans>Something went wrong. Please try again.</Trans>
                )
            }
            onRetry={reset}
        />
    );
}
