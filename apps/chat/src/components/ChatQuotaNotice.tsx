'use client';

import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

import { QuotaBlock } from '#/lib/quotaBlock.js';

// The agent asks for at least this long before re-checking an unavailable quota.
const RETRY_DELAY_SECONDS = 5;

interface ChatQuotaNoticeProps {
    block: QuotaBlock;
    /** Opens the host's Redeem sub-page; omitted outside the host. */
    onRedeem?: () => void;
    onRetry: () => void;
    className?: string;
}

/** Takes the composer's place while the AI quota blocks sending. */
export const ChatQuotaNotice = memo(function ChatQuotaNotice({
    block,
    onRedeem,
    onRetry,
    className,
}: ChatQuotaNoticeProps) {
    const [retryIn, setRetryIn] = useState(RETRY_DELAY_SECONDS);

    useEffect(() => {
        if (block !== QuotaBlock.Unavailable) return;
        setRetryIn(RETRY_DELAY_SECONDS);
        const timer = window.setInterval(() => {
            setRetryIn((seconds) => {
                if (seconds <= 1) window.clearInterval(timer);
                return Math.max(seconds - 1, 0);
            });
        }, 1000);
        return () => window.clearInterval(timer);
    }, [block]);

    const message =
        block === QuotaBlock.InsufficientCredits ? (
            <Trans>You're out of AI credits. Redeem an invite code to keep chatting.</Trans>
        ) : block === QuotaBlock.NotEligible ? (
            <Trans>This account isn't eligible for Firefly AI yet. Contact an admin to join the whitelist.</Trans>
        ) : block === QuotaBlock.Unavailable ? (
            <Trans>We couldn't check your AI credits right now. Please try again later.</Trans>
        ) : (
            <Trans>This account is unavailable.</Trans>
        );

    return (
        <div
            role="alert"
            className={cn(
                'flex w-full flex-col items-center gap-3 rounded-3xl bg-lightBg px-6 py-5 text-center',
                className,
            )}
        >
            <AlertCircleIcon width={24} height={24} className="text-second" aria-hidden />
            <p className="text-medium text-main">{message}</p>
            {block === QuotaBlock.InsufficientCredits && onRedeem ? (
                <ActionButton size="sm" onClick={onRedeem}>
                    <Trans>Redeem</Trans>
                </ActionButton>
            ) : block === QuotaBlock.Unavailable ? (
                <ActionButton size="sm" variant="secondary" disabled={retryIn > 0} onClick={onRetry}>
                    {retryIn > 0 ? <Trans>Try again ({retryIn}s)</Trans> : <Trans>Try again</Trans>}
                </ActionButton>
            ) : null}
        </div>
    );
});
