'use client';

import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { ActionButton } from '#/ActionButton.js';
import { NoResultsFallback, type NoResultsFallbackProps } from '#/NoResultsFallback.js';

export interface LoadErrorFallbackProps extends Omit<
    NoResultsFallbackProps,
    'message' | 'action' | 'illustration' | 'icon'
> {
    /** What failed to load. Defaults to "Failed to load". */
    message?: ReactNode;
    /** Shows a Retry button when set. */
    onRetry?: () => void;
    /** Puts the Retry button in its loading state. */
    retrying?: boolean;
}

/** The placeholder for a list, panel or page whose request failed. Same sizes and spacing as NoResultsFallback. */
export function LoadErrorFallback({ message, onRetry, retrying, size = 'lg', ...rest }: LoadErrorFallbackProps) {
    return (
        <NoResultsFallback
            {...rest}
            size={size}
            icon={size === 'sm' ? undefined : <AlertCircleIcon />}
            illustration={false}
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
