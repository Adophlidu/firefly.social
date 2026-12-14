'use client';

import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

interface CardsErrorStateProps {
    onRetry: () => void;
    /** Defaults to a generic "Failed to load." */
    message?: ReactNode;
    className?: string;
}

export const CardsErrorState = memo(function CardsErrorState({ onRetry, message, className }: CardsErrorStateProps) {
    return (
        <div
            role="alert"
            className={cn(
                'flex flex-col items-center justify-center gap-3 rounded-2xl bg-primaryBottom px-4 py-10 text-center',
                className,
            )}
        >
            <p className="text-sm leading-5 text-second">
                {message ?? <Trans>Failed to load. Please try again.</Trans>}
            </p>
            <ClickableButton
                className="h-9 rounded-full bg-main px-5 text-sm font-semibold text-primaryBottom transition-opacity hover:opacity-80"
                onClick={onRetry}
            >
                <Trans>Retry</Trans>
            </ClickableButton>
        </div>
    );
});
