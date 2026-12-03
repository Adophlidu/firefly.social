'use client';

import {
    captureException,
    classifyError,
    ExceptionId,
    isChunkErrorReloadExhausted,
    isChunkLoadError,
    reloadOnceForChunkError,
} from '@dimensiondev/exception-tracker';
import { Component, type ErrorInfo, type ReactNode } from 'react';

export interface NormalizedError {
    type: string;
    message: string;
    stack: string;
}

export interface ErrorBoundaryProps {
    children?: ReactNode;
    /** Disable automatic error reporting */
    disableAutoReport?: boolean;
    /** Return true to rethrow the error past this boundary instead of rendering the crash UI (e.g. to let an outer boundary own a dedicated screen for it). */
    shouldRethrow?: (error: unknown) => boolean;
    /** Renders the crash UI once an error is caught. `cause` is the caught error itself, for a fallback that branches on its class. */
    renderCrash: (props: { error: NormalizedError; cause: Error; onRetry: () => void }) => ReactNode;
}

interface ErrorBoundaryState {
    error: Error | null;
    reported: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    static getDerivedStateFromError(error: unknown) {
        return { error, reported: false };
    }

    override state: ErrorBoundaryState = { error: null, reported: false };

    override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
        // Errors the caller wants escalated past this boundary (via shouldRethrow)
        // are handled by an outer boundary. Don't report or render here.
        if (this.props.shouldRethrow?.(error)) {
            return;
        }

        // Skip if auto-reporting is disabled or already reported
        if (this.props.disableAutoReport || this.state.reported) {
            return;
        }

        // Mark as reported to prevent duplicates
        this.setState({ reported: true });

        const isChunk = isChunkLoadError(error);

        // Report the error with component stack information
        captureException(classifyError(error, ExceptionId.UI_CRASH), error, {
            handler: 'ErrorBoundary.tsx',
            componentStack: errorInfo.componentStack?.substring(0, 1000) ?? 'unavailable',
        });

        // Lazy-loaded chunks (React.lazy()/dynamic imports) throw during render,
        // which lands here rather than in window.onerror — the global recovery
        // handler never sees it. Reload once per failure cycle instead of
        // leaving the user stuck on the crash card (see error.tsx/global-error.tsx
        // for the same pattern at the route-boundary level).
        if (isChunk) reloadOnceForChunkError(error);
    }

    override render() {
        if (!this.state.error) return <>{this.props.children}</>;
        // Re-throw errors the caller flagged via shouldRethrow so they bubble
        // past this boundary to whatever outer boundary owns a dedicated
        // screen for them. Without this they'd be swallowed as a generic crash card.
        if (this.props.shouldRethrow?.(this.state.error)) throw this.state.error;
        // A reload is pending for a transient chunk-load failure. Render
        // nothing instead of the crash UI — the reload replaces this section
        // shortly. Once the one-shot reload is exhausted (already tried and
        // didn't fix it, e.g. genuine post-deploy skew), fall through to the
        // real crash UI below instead of leaving the user stuck on a blank
        // section forever.
        if (isChunkLoadError(this.state.error) && !isChunkErrorReloadExhausted(this.state.error)) return null;
        return this.props.renderCrash({
            error: this.normalizedError,
            cause: this.state.error,
            onRetry: () => this.setState({ error: null, reported: false }),
        });
    }

    private get normalizedError(): NormalizedError {
        let stack = '<stack not available>';
        let type = 'UnknownError';
        let message = 'unknown error';
        if (!this.state.error) return { stack, type, message };

        try {
            stack = String(this.state.error.stack!) || '<stack not available>';
        } catch {}

        try {
            type = String(this.state.error.name) || '<type not available>';
        } catch {}

        try {
            message = String(this.state.error.message) || '<message not available>';
        } catch {}

        return { stack, type, message };
    }
}
