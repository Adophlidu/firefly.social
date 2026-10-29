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
    /** `card` takes the composer's place in a thread; `inline` is a one-line tip under a locked blank-chat composer. */
    variant?: 'card' | 'inline';
    /** Opens the host's Redeem sub-page; omitted outside the host. */
    onRedeem?: () => void;
    onRetry: () => void;
    className?: string;
}

const QuotaMessage = memo(function QuotaMessage({ block, onRedeem }: { block: QuotaBlock; onRedeem?: () => void }) {
    if (block === QuotaBlock.InsufficientCredits) {
        return onRedeem ? (
            <Trans>
                You're out of AI credits.{' '}
                <button type="button" className="text-highlight hover:underline" onClick={onRedeem}>
                    Redeem an invite code
                </button>{' '}
                to keep chatting.
            </Trans>
        ) : (
            <Trans>You're out of AI credits. Redeem an invite code to keep chatting.</Trans>
        );
    }
    if (block === QuotaBlock.NotEligible) {
        return <Trans>This account isn't eligible for Firefly AI yet. Contact an admin to join the whitelist.</Trans>;
    }
    if (block === QuotaBlock.Unavailable) {
        return <Trans>We couldn't check your AI credits right now. Please try again later.</Trans>;
    }
    return <Trans>This account is unavailable.</Trans>;
});

/** Explains why the AI quota blocks sending. */
export const ChatQuotaNotice = memo(function ChatQuotaNotice({
    block,
    variant = 'card',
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

    if (variant === 'inline') {
        return (
            <div
                role="alert"
                className={cn(
                    'flex w-full items-center justify-center gap-1.5 text-center text-caption text-second',
                    className,
                )}
            >
                <AlertCircleIcon width={16} height={16} className="shrink-0" aria-hidden />
                <p>
                    <QuotaMessage block={block} onRedeem={onRedeem} />
                </p>
            </div>
        );
    }

    return (
        <div
            role="alert"
            className={cn(
                'flex w-full flex-col items-center gap-3 rounded-3xl bg-lightBg px-6 py-5 text-center',
                className,
            )}
        >
            <AlertCircleIcon width={24} height={24} className="text-second" aria-hidden />
            <p className="text-medium text-main">
                <QuotaMessage block={block} onRedeem={onRedeem} />
            </p>
            {block === QuotaBlock.Unavailable ? (
                <ActionButton size="sm" variant="secondary" disabled={retryIn > 0} onClick={onRetry}>
                    {retryIn > 0 ? <Trans>Try again ({retryIn}s)</Trans> : <Trans>Try again</Trans>}
                </ActionButton>
            ) : null}
        </div>
    );
});
