'use client';

import ArrowUpTrayIcon from '@dimensiondev/assets/arrow-up-tray.svg';
import CheckIcon from '@dimensiondev/assets/check.svg';
import CopyIcon from '@dimensiondev/assets/copy.svg';
import ReloadIcon from '@dimensiondev/assets/reload.svg';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo, type ReactNode, useEffect, useRef, useState } from 'react';

export interface MessageActionsProps {
    text: string;
    copyLabel: string;
    copiedLabel: string;
    shareLabel?: string;
    reloadLabel?: string;
    onShare?: () => void;
    onReload?: () => void;
    className?: string;
}

function ActionIconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
    return (
        <Tooltip content={label} placement="bottom">
            <button
                type="button"
                aria-label={label}
                className="text-second hover:bg-lightBg hover:text-main rounded p-1.5"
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
    onShare,
    onReload,
    className,
}: MessageActionsProps) {
    const [copied, setCopied] = useState(false);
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

    const showCopy = Boolean(text);
    const showShare = Boolean(onShare && shareLabel);
    const showReload = Boolean(onReload && reloadLabel);

    if (!showCopy && !showShare && !showReload) return null;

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
        </div>
    );
});
