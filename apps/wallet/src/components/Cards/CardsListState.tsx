import { RefreshIcon } from '@dimensiondev/icons/RefreshIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { TabEmptyState } from '#/components/FireflyWallet/TabEmptyState.js';

const ACTION_CLASS_NAME =
    'inline-flex h-9 items-center gap-1.5 rounded-full bg-ui-v2-surface-base px-4 text-sm font-medium text-ui-v2-text-primary duration-100 active:scale-[0.98]';

interface Props {
    message: ReactNode;
    /** `retry` adds a Retry button that calls `onRetry`; an empty state has no action. */
    action?: 'retry';
    onRetry?: () => void;
    className?: string;
}

/**
 * The empty and error states of the Cards lists: the wallet's empty illustration, a message and,
 * for an error, a Retry button. Every state has the same height so the Portfolio tabs do not jump.
 */
export const CardsListState = memo(function CardsListState({ message, action, onRetry, className }: Props) {
    return (
        <div className={cn('flex w-full flex-col items-center', className)}>
            <TabEmptyState message={message} className={action ? 'pb-4' : undefined} />
            {action === 'retry' ? (
                <button type="button" className={ACTION_CLASS_NAME} onClick={onRetry}>
                    <RefreshIcon width={14} height={14} />
                    <Trans>Retry</Trans>
                </button>
            ) : null}
        </div>
    );
});

/** Placeholder cells while the collection loads. */
export function CardsCellSkeletons({ count = 2 }: { count?: number }) {
    return (
        <div className="flex w-full flex-col gap-4">
            {Array.from({ length: count }, (_, index) => (
                <div key={index} className="h-[254px] w-full animate-pulse rounded-2xl bg-ui-v2-surface-elevated" />
            ))}
        </div>
    );
}
