'use client';

import type { ReactNode } from 'react';

import { ErrorBoundary, type ErrorBoundaryProps } from '#/ErrorBoundary.js';

export interface SilentErrorBoundaryProps {
    children?: ReactNode;
    /** Disable automatic error reporting */
    disableAutoReport?: boolean;
    /** Return true to rethrow the error past this boundary instead of failing silently. */
    shouldRethrow?: ErrorBoundaryProps['shouldRethrow'];
}

/**
 * For overlay/utility trees mounted as siblings of a page's main content
 * (modals, notification listeners, background sync widgets, ...). A crash
 * there — most often a stale chunk failing to load — must never surface a
 * crash card in place of the whole page: it fails closed by unmounting just
 * that subtree and reporting the error, instead of rendering any UI.
 */
export function SilentErrorBoundary({ children, disableAutoReport, shouldRethrow }: SilentErrorBoundaryProps) {
    return (
        <ErrorBoundary disableAutoReport={disableAutoReport} shouldRethrow={shouldRethrow} renderCrash={() => null}>
            {children}
        </ErrorBoundary>
    );
}
