'use client';

import { ErrorBoundary as GenericErrorBoundary } from '@dimensiondev/ui/ErrorBoundary';
import type { ReactNode } from 'react';

import { type CrashProps, CrashUI } from '#/components/ErrorBoundary/Crash.js';
import { FireflyUnauthorizedError } from '#/constants/error.js';

interface ErrorBoundaryProps extends Partial<CrashProps> {
    children?: ReactNode;
    /** Disable automatic error reporting */
    disableAutoReport?: boolean;
}

export function ErrorBoundary({ children, disableAutoReport, ...crashProps }: ErrorBoundaryProps) {
    return (
        <GenericErrorBoundary
            disableAutoReport={disableAutoReport}
            shouldRethrow={(error) => FireflyUnauthorizedError.is(error)}
            renderCrash={({ error, onRetry }) => <CrashUI onRetry={onRetry} {...crashProps} {...error} />}
        >
            {children}
        </GenericErrorBoundary>
    );
}
