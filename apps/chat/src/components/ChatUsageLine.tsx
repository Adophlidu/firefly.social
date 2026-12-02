'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { formatCompactCount } from '@dimensiondev/utils/nFormatter';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { ChatUsageSummaryText } from '#/components/ChatUsageSummary.js';
import type { UsageCommandNotice, UsageWarning } from '#/hooks/useAiUsage.js';

interface ChatUsageLineProps {
    /** A `/usage` result; wins over the warning. */
    usageCommandNotice: UsageCommandNotice | null;
    /** A usage reminder to show. */
    usageWarning: UsageWarning | null;
    /** Closes a critical reminder, which does not hide by itself. */
    onDismissUsageWarning: () => void;
    isIncognito: boolean;
    /** Embedded only: the host opens its redeem dialog. */
    onRedeem?: () => void;
}

const UsageWarningText = memo(function UsageWarningText({
    usageWarning,
    onRedeem,
}: {
    usageWarning: UsageWarning;
    onRedeem?: () => void;
}) {
    // Named to keep the existing catalog ids.
    const usageWarningPercent = usageWarning.usedPercent;

    if (usageWarning.level === 'critical' && usageWarning.remainingCredits !== undefined) {
        const remaining = formatCompactCount(usageWarning.remainingCredits);
        return onRedeem ? (
            <Trans>
                Only {remaining} credits left.{' '}
                <button type="button" className="underline" onClick={onRedeem}>
                    Redeem a code
                </button>{' '}
                to keep chatting.
            </Trans>
        ) : (
            <Trans>Only {remaining} credits left. Redeem a code to keep chatting.</Trans>
        );
    }

    return onRedeem ? (
        <Trans>
            You've used {usageWarningPercent}% of your usage limit.{' '}
            <button type="button" className="underline" onClick={onRedeem}>
                Redeem a code
            </button>{' '}
            to claim more.
        </Trans>
    ) : (
        <Trans>You've used {usageWarningPercent}% of your usage limit. Redeem a code to claim more.</Trans>
    );
});

/** A usage warning or `/usage` summary above the composer. The standing disclaimer lives in the composer. */
export const ChatUsageLine = memo(function ChatUsageLine({
    usageCommandNotice,
    usageWarning,
    onDismissUsageWarning,
    isIncognito,
    onRedeem,
}: ChatUsageLineProps) {
    const { t } = useLingui();
    const isWarning = usageCommandNotice !== null || usageWarning !== null;
    if (!isWarning && !isIncognito) return null;
    // Only a critical reminder stays up, so only it gets a close button.
    const isDismissible = !usageCommandNotice && usageWarning?.level === 'critical';

    const line = (
        <p
            className={cn(
                'max-w-2xl text-center text-caption transition-colors',
                isDismissible ? null : 'mb-2',
                isWarning ? 'text-warn' : 'text-second',
            )}
        >
            {usageCommandNotice ? (
                usageCommandNotice.kind === 'error' ? (
                    <Trans>Failed to load AI usage</Trans>
                ) : (
                    <ChatUsageSummaryText
                        usage={usageCommandNotice.usage}
                        totalCredits={usageCommandNotice.totalCredits}
                        remainingCredits={usageCommandNotice.remainingCredits}
                    />
                )
            ) : usageWarning ? (
                <UsageWarningText usageWarning={usageWarning} onRedeem={onRedeem} />
            ) : (
                <Trans>No history, memory, or wallet.</Trans>
            )}
        </p>
    );

    if (!isDismissible) return line;

    return (
        <div className="mb-2 flex max-w-2xl items-center justify-center gap-1">
            {line}
            <IconButton icon={CloseIcon} size="sm" label={t`Dismiss`} onClick={onDismissUsageWarning} />
        </div>
    );
});
