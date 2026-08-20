'use client';

import CheckIcon from '@dimensiondev/assets/check.svg';
import CopyIcon from '@dimensiondev/assets/copy.svg';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo, useEffect, useRef, useState } from 'react';

export interface MessageActionsProps {
    text: string;
    copyLabel: string;
    copiedLabel: string;
    className?: string;
}

export const MessageActions = memo(function MessageActions({
    text,
    copyLabel,
    copiedLabel,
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

    if (!text) return null;

    const label = copied ? copiedLabel : copyLabel;

    return (
        <div className={classNames('flex items-center gap-1', className)}>
            <Tooltip content={label} placement="bottom">
                <button
                    type="button"
                    aria-label={label}
                    className="text-second hover:bg-lightBg hover:text-main rounded p-1.5"
                    onClick={handleCopy}
                >
                    {copied ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
                </button>
            </Tooltip>
        </div>
    );
});
