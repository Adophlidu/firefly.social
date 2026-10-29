'use client';

import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

interface ChatUsageWarningProps {
    usedPercent: number;
    /** Opens the host's Usage settings; omitted outside the host. */
    onViewUsage?: () => void;
    onDismiss: () => void;
    className?: string;
}

/** One-line warning that the AI quota is running low, floated over the composer. */
export const ChatUsageWarning = memo(function ChatUsageWarning({
    usedPercent,
    onViewUsage,
    onDismiss,
    className,
}: ChatUsageWarningProps) {
    const { t } = useLingui();

    return (
        // Opaque base under the tint: it floats over the message list.
        <div role="status" className={cn('max-w-full rounded-full bg-primaryBottom shadow-popover', className)}>
            <div className="flex items-center gap-1.5 rounded-full bg-warn/15 py-1.5 pl-3 pr-1.5 text-caption text-warn">
                <AlertCircleIcon width={16} height={16} className="shrink-0" aria-hidden />
                <p className="min-w-0 truncate">
                    <Trans>You've used {usedPercent}% of your AI usage.</Trans>
                    {onViewUsage ? (
                        <>
                            {' '}
                            <button type="button" className="font-bold hover:underline" onClick={onViewUsage}>
                                <Trans>View usage</Trans>
                            </button>
                        </>
                    ) : null}
                </p>
                <button
                    type="button"
                    aria-label={t`Dismiss`}
                    className="flex size-5 shrink-0 items-center justify-center rounded-full hover:bg-warn/20"
                    onClick={onDismiss}
                >
                    <CloseIcon width={14} height={14} aria-hidden />
                </button>
            </div>
        </div>
    );
});
