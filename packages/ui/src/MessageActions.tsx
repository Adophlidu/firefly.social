'use client';

import ArrowUpTrayIcon from '@dimensiondev/assets/arrow-up-tray.svg';
import CheckIcon from '@dimensiondev/assets/check.svg';
import CopyIcon from '@dimensiondev/assets/copy.svg';
import ReloadIcon from '@dimensiondev/assets/reload.svg';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { HandThumbDownIcon, HandThumbUpIcon } from '@heroicons/react/24/outline';
import {
    HandThumbDownIcon as HandThumbDownSolidIcon,
    HandThumbUpIcon as HandThumbUpSolidIcon,
} from '@heroicons/react/24/solid';
import { memo, type ReactNode, useEffect, useRef, useState } from 'react';

export type MessageFeedback = 'like' | 'dislike';

export interface MessageActionsProps {
    text: string;
    copyLabel: string;
    copiedLabel: string;
    shareLabel?: string;
    reloadLabel?: string;
    /** Like and dislike show only when both labels are given. */
    likeLabel?: string;
    dislikeLabel?: string;
    onShare?: () => void;
    onReload?: () => void;
    /** Called with the new selection, or null when it is cleared. */
    onFeedback?: (feedback: MessageFeedback | null) => void;
    className?: string;
}

function ActionIconButton({
    label,
    onClick,
    pressed,
    children,
}: {
    label: string;
    onClick: () => void;
    pressed?: boolean;
    children: ReactNode;
}) {
    return (
        <Tooltip content={label} placement="bottom">
            <button
                type="button"
                aria-label={label}
                aria-pressed={pressed}
                className={classNames(
                    'hover:bg-lightBg hover:text-main rounded p-1.5',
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
    reloadLabel,
    likeLabel,
    dislikeLabel,
    onShare,
    onReload,
    onFeedback,
    className,
}: MessageActionsProps) {
    const [copied, setCopied] = useState(false);
    const [feedback, setFeedback] = useState<MessageFeedback | null>(null);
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
        setFeedback(next);
        onFeedback?.(next);
    };

    const showCopy = Boolean(text);
    const showShare = Boolean(onShare && shareLabel);
    const showReload = Boolean(onReload && reloadLabel);
    const showFeedback = Boolean(likeLabel && dislikeLabel);

    if (!showCopy && !showShare && !showReload && !showFeedback) return null;

    const copyButtonLabel = copied ? copiedLabel : copyLabel;

    return (
        <div className={classNames('flex items-center gap-1', className)}>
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
                <ActionIconButton label={shareLabel} onClick={onShare}>
                    <ArrowUpTrayIcon width={16} height={16} />
                </ActionIconButton>
            ) : null}
            {likeLabel && dislikeLabel && feedback !== 'dislike' ? (
                <ActionIconButton
                    label={likeLabel}
                    pressed={feedback === 'like'}
                    onClick={() => toggleFeedback('like')}
                >
                    {feedback === 'like' ? (
                        <HandThumbUpSolidIcon width={16} height={16} />
                    ) : (
                        <HandThumbUpIcon width={16} height={16} />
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
                        <HandThumbDownSolidIcon width={16} height={16} />
                    ) : (
                        <HandThumbDownIcon width={16} height={16} />
                    )}
                </ActionIconButton>
            ) : null}
        </div>
    );
});
