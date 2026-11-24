'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { ChatUsageSummaryText } from '#/components/ChatUsageSummary.js';
import type { UsageCommandNotice } from '#/hooks/useAiUsage.js';

interface ChatUsageLineProps {
    /** A `/usage` result; wins over the warning. */
    usageCommandNotice: UsageCommandNotice | null;
    /** A used percent to warn about. */
    usageWarningPercent: number | null;
    isIncognito: boolean;
    /** Embedded only: the host opens its redeem dialog. */
    onRedeem?: () => void;
}

/** A usage warning or `/usage` summary above the composer. The standing disclaimer lives in the composer. */
export const ChatUsageLine = memo(function ChatUsageLine({
    usageCommandNotice,
    usageWarningPercent,
    isIncognito,
    onRedeem,
}: ChatUsageLineProps) {
    const isWarning = usageCommandNotice !== null || usageWarningPercent !== null;
    if (!isWarning && !isIncognito) return null;

    return (
        <p
            className={cn(
                'mb-2 max-w-2xl text-center text-caption transition-colors',
                isWarning ? 'text-warn' : 'text-second',
            )}
        >
            {usageCommandNotice ? (
                usageCommandNotice.kind === 'error' ? (
                    <Trans>Failed to load AI usage.</Trans>
                ) : (
                    <ChatUsageSummaryText
                        usage={usageCommandNotice.usage}
                        totalCredits={usageCommandNotice.totalCredits}
                        remainingCredits={usageCommandNotice.remainingCredits}
                    />
                )
            ) : usageWarningPercent !== null ? (
                onRedeem ? (
                    <Trans>
                        You've used {usageWarningPercent}% of your usage limit.{' '}
                        <button type="button" className="underline" onClick={onRedeem}>
                            Redeem a code
                        </button>{' '}
                        to claim more.
                    </Trans>
                ) : (
                    <Trans>You've used {usageWarningPercent}% of your usage limit. Redeem a code to claim more.</Trans>
                )
            ) : (
                <Trans>No history, memory, or wallet.</Trans>
            )}
        </p>
    );
});
