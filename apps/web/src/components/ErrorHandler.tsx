'use client';

import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { AuthenticationError } from '@dimensiondev/utils/error';
import { Trans } from '@lingui/react/macro';
import type { HTMLProps } from 'react';

import { FetchError } from '#/constants/error.js';
import { Image } from '#/esm/Image.js';
import { getErrorMessageFromFetchError } from '#/helpers/getErrorMessageFromFetchError.js';

interface ErrorHandlerProps extends HTMLProps<HTMLDivElement> {
    error: Error;
    reset: () => void;
}

export function ErrorHandler({ error, reset, className }: ErrorHandlerProps) {
    return (
        <div className={cn('flex h-screen flex-col items-center justify-center', className)}>
            <Image src="/image/radar.png" width={200} height={106} alt="Something went wrong. Please try again." />
            <div className="mt-11 break-all px-4 text-sm font-bold">
                {error instanceof FetchError ? (
                    getErrorMessageFromFetchError(error)
                ) : error instanceof AuthenticationError ? (
                    <Trans>Unauthorized. Please check your login.</Trans>
                ) : (
                    <Trans>Something went wrong. Please try again.</Trans>
                )}
            </div>
            <ActionButton className="mt-6 w-auto flex-none whitespace-nowrap" onClick={() => reset()}>
                <LoadingIcon size="sm" animate={false} className="mr-1 inline-block" />
                <Trans>Refresh</Trans>
            </ActionButton>
        </div>
    );
}
