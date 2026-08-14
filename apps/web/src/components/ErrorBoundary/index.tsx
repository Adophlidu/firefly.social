'use client';

import { ErrorBoundary as GenericErrorBoundary } from '@dimensiondev/ui/ErrorBoundary';
import { SilentErrorBoundary as GenericSilentErrorBoundary } from '@dimensiondev/ui/SilentErrorBoundary';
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

/**
 * For overlay/utility trees mounted as siblings of the page content (modals,
 * the wallet stack, notification listeners, ...). A crash there — most often
 * a stale chunk failing to load — must never take the crash card over the
 * whole page: it fails closed by unmounting just that overlay and reporting
 * the error (chunk errors still get their one-shot auto-reload from the
 * underlying boundary), instead of surfacing any UI in its place.
 */
export function SilentErrorBoundary({ children }: { children?: ReactNode }) {
    return (
        <GenericSilentErrorBoundary shouldRethrow={(error) => FireflyUnauthorizedError.is(error)}>
            {children}
        </GenericSilentErrorBoundary>
    );
}
