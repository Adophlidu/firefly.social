'use client';

import PageErrorIcon from '@dimensiondev/assets/radar.svg';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { ActionButton } from '#/ActionButton.js';
import { NoResultsFallback, type NoResultsFallbackProps } from '#/NoResultsFallback.js';

export interface LoadErrorFallbackProps extends Omit<
    NoResultsFallbackProps,
    'message' | 'action' | 'illustration' | 'icon'
> {
    /** "Failed to load" or "Failed to load {thing}". No period. A hint or the server message goes in `description`. */
    message?: ReactNode;
    /** Shows a Retry button when set. */
    onRetry?: () => void;
    /** Puts the Retry button in its loading state. */
    retrying?: boolean;
}

/** A list, panel or page whose request failed. Same sizes and spacing as NoResultsFallback. Title is "Failed to load" or "Failed to load {thing}". */
export function LoadErrorFallback({ message, onRetry, retrying, size = 'lg', ...rest }: LoadErrorFallbackProps) {
    return (
        <NoResultsFallback
            {...rest}
            size={size}
            illustration={size === 'sm' ? false : PageErrorIcon}
            message={message ?? <Trans>Failed to load</Trans>}
            action={
                onRetry ? (
                    <ActionButton size="sm" variant="secondary" loading={retrying} onClick={onRetry}>
                        <Trans>Retry</Trans>
                    </ActionButton>
                ) : undefined
            }
        />
    );
}
