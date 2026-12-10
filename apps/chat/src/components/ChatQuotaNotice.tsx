'use client';

import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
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

const QuotaMessage = memo(function QuotaMessage({ block, onRedeem }: { block: QuotaBlock; onRedeem?: () => void }) {
    if (block === QuotaBlock.InsufficientCredits) {
        return onRedeem ? (
            <Trans>
                You're out of AI credits.{' '}
                <button type="button" className="text-highlight hover:underline" onClick={onRedeem}>
                    Redeem a code
                </button>{' '}
                to keep chatting.
            </Trans>
        ) : (
            <Trans>You're out of AI credits. Redeem a code to keep chatting.</Trans>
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

/** A one-line tip explaining why the AI quota locks the composer. */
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

    return (
        <div
            role="alert"
            className={cn(
                'flex w-full items-center justify-center gap-1.5 text-center text-caption text-second',
                className,
            )}
        >
            <AlertCircleIcon width={16} height={16} className="shrink-0" aria-hidden />
            <p className="whitespace-nowrap">
                <QuotaMessage block={block} onRedeem={onRedeem} />
                {block === QuotaBlock.Unavailable ? (
                    <>
                        {' '}
                        <button
                            type="button"
                            className="text-highlight enabled:hover:underline disabled:opacity-50"
                            disabled={retryIn > 0}
                            onClick={onRetry}
                        >
                            {retryIn > 0 ? <Trans>Try again ({retryIn}s)</Trans> : <Trans>Try again</Trans>}
                        </button>
                    </>
                ) : null}
            </p>
        </div>
    );
});
