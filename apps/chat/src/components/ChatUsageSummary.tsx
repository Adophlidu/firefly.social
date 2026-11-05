'use client';

import { formatCompactCount } from '@dimensiondev/utils/nFormatter';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

/** `/usage`: the credit summary that briefly replaces the disclaimer line. */
export const ChatUsageSummaryText = memo(function ChatUsageSummaryText({
    usage,
    totalCredits,
    remainingCredits,
}: {
    usage: { limitReached: boolean; usedPercent: number };
    totalCredits: string;
    remainingCredits: string;
}) {
    const claimed = formatCompactCount(totalCredits);
    const remaining = formatCompactCount(remainingCredits);

    if (usage.limitReached) {
        return (
            <Trans>Claimed {claimed} credits. You've used all of them. Redeem an invite code to keep chatting.</Trans>
        );
    }

    return (
        <Trans>
            Claimed {claimed} credits. Used {usage.usedPercent}%. {remaining} credits remain.
        </Trans>
    );
});
