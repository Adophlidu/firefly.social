'use client';

import type { resolveAiQuotaUsage } from '@dimensiondev/ai-quota/helpers';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { ChatUsageSummaryText } from '#/components/ChatUsageSummary.js';

export type UsageCommandNotice =
    | {
          token: number;
          kind: 'summary';
          usage: ReturnType<typeof resolveAiQuotaUsage>;
          totalCredits: string;
          remainingCredits: string;
      }
    | { token: number; kind: 'error' };

interface ChatUsageLineProps {
    /** A `/usage` result; wins over the warning. */
    usageCommandNotice: UsageCommandNotice | null;
    /** A used percent to warn about. */
    usageWarningPercent: number | null;
    isIncognito: boolean;
    /** Embedded only: the host opens its redeem dialog. */
    onRedeem?: () => void;
}

/** The line under a thread: the disclaimer, or briefly a usage warning or `/usage` summary in its place. */
export const ChatUsageLine = memo(function ChatUsageLine({
    usageCommandNotice,
    usageWarningPercent,
    isIncognito,
    onRedeem,
}: ChatUsageLineProps) {
    const isWarning = usageCommandNotice !== null || usageWarningPercent !== null;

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
            ) : isIncognito ? (
                <Trans>No history, memory, or wallet.</Trans>
            ) : (
                <Trans>Firefly AI can make mistakes. Always do your own research.</Trans>
            )}
        </p>
    );
});
