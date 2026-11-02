'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CopyIcon } from '@dimensiondev/icons/CopyIcon';
import { ReloadIcon } from '@dimensiondev/icons/ReloadIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { ThumbDownIcon } from '@dimensiondev/icons/ThumbDownIcon';
import { ThumbUpIcon } from '@dimensiondev/icons/ThumbUpIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode, useEffect, useRef, useState } from 'react';

import { LoadingIcon } from '#/LoadingIcon.js';

export type MessageFeedback = 'like' | 'dislike';

export interface MessageActionsProps {
    text: string;
    copyLabel: string;
    copiedLabel: string;
    shareLabel?: string;
    /** Replaces the share glyph with a spinner while a share link is being created. */
    shareLoading?: boolean;
    /** Disables share without a spinner (e.g. another share is already in flight). */
    shareDisabled?: boolean;
    reloadLabel?: string;
    /** Like and dislike show only when both labels are given. */
    likeLabel?: string;
    dislikeLabel?: string;
    onShare?: () => void;
    onReload?: () => void;
    /** Controlled selection. Omit to let the buttons keep their own state. */
    feedback?: MessageFeedback | null;
    /** Called with the new selection, or null when it is cleared. */
    onFeedback?: (feedback: MessageFeedback | null) => void;
    className?: string;
}

function ActionIconButton({
    label,
    onClick,
    pressed,
    disabled,
    children,
}: {
    label: string;
    onClick: () => void;
    pressed?: boolean;
    disabled?: boolean;
    children: ReactNode;
}) {
    return (
        <Tooltip content={label} placement="bottom">
            <button
                type="button"
                aria-label={label}
                aria-pressed={pressed}
                aria-busy={disabled || undefined}
                disabled={disabled}
                className={cn(
                    'hover:bg-lightBg hover:text-main rounded p-1.5 disabled:cursor-not-allowed disabled:opacity-50',
                    pressed ? 'text-main' : 'text-second',
                )}
                onClick={onClick}
            >
                {children}
            </button>
        </Tooltip>
    );
}

export const MessageActions = memo(function MessageActions({
    text,
    copyLabel,
    copiedLabel,
    shareLabel,
    shareLoading = false,
    shareDisabled = false,
    reloadLabel,
    likeLabel,
    dislikeLabel,
    onShare,
    onReload,
    feedback: controlledFeedback,
    onFeedback,
    className,
}: MessageActionsProps) {
    const [copied, setCopied] = useState(false);
    const [localFeedback, setLocalFeedback] = useState<MessageFeedback | null>(null);
    const feedback = controlledFeedback === undefined ? localFeedback : controlledFeedback;
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(
        () => () => {
            if (timerRef.current !== null) clearTimeout(timerRef.current);
        },
        [],
    );

    const handleCopy = () => {
        if (copied) return;
        void navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            timerRef.current = setTimeout(() => setCopied(false), 1000);
        });
    };

    const toggleFeedback = (value: MessageFeedback) => {
        const next = feedback === value ? null : value;
        setLocalFeedback(next);
        onFeedback?.(next);
    };

    const showCopy = Boolean(text);
    const showShare = Boolean(onShare && shareLabel);
    const showReload = Boolean(onReload && reloadLabel);
    const showFeedback = Boolean(likeLabel && dislikeLabel);

    if (!showCopy && !showShare && !showReload && !showFeedback) return null;

    const copyButtonLabel = copied ? copiedLabel : copyLabel;

    return (
        <div className={cn('flex items-center gap-1', className)}>
            {onReload && reloadLabel ? (
                <ActionIconButton label={reloadLabel} onClick={onReload}>
                    <ReloadIcon width={17} height={17} />
                </ActionIconButton>
            ) : null}
            {showCopy ? (
                <ActionIconButton label={copyButtonLabel} onClick={handleCopy}>
                    {copied ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
                </ActionIconButton>
            ) : null}
            {onShare && shareLabel ? (
                <ActionIconButton label={shareLabel} onClick={onShare} disabled={shareLoading || shareDisabled}>
                    {shareLoading ? <LoadingIcon size="sm" /> : <ShareIcon width={16} height={16} />}
                </ActionIconButton>
            ) : null}
            {likeLabel && dislikeLabel && feedback !== 'dislike' ? (
                <ActionIconButton
                    label={likeLabel}
                    pressed={feedback === 'like'}
                    onClick={() => toggleFeedback('like')}
                >
                    {feedback === 'like' ? (
                        <ThumbUpIcon variant="filled" width={16} height={16} />
                    ) : (
                        <ThumbUpIcon width={16} height={16} />
                    )}
                </ActionIconButton>
            ) : null}
            {likeLabel && dislikeLabel && feedback !== 'like' ? (
                <ActionIconButton
                    label={dislikeLabel}
                    pressed={feedback === 'dislike'}
                    onClick={() => toggleFeedback('dislike')}
                >
                    {feedback === 'dislike' ? (
                        <ThumbDownIcon variant="filled" width={16} height={16} />
                    ) : (
                        <ThumbDownIcon width={16} height={16} />
                    )}
                </ActionIconButton>
            ) : null}
        </div>
    );
});
