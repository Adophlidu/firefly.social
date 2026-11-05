'use client';

import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

/** Credit amounts are decimal integer strings; format them as BigInt so large values keep precision. */
function formatCredits(value: string, locale: string) {
    try {
        return BigInt(value).toLocaleString(locale);
    } catch {
        return value;
    }
}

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
    const { i18n } = useLingui();
    const claimed = formatCredits(totalCredits, i18n.locale);
    const remaining = formatCredits(remainingCredits, i18n.locale);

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
