'use client';

import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { CheckIcon } from '@heroicons/react/24/outline';
import { useEffect, useRef, useState } from 'react';

import { CopyIcon } from '#/components/CopyIcon.js';

interface MessageActionsProps {
    text: string;
    className?: string;
}

/**
 * Response actions row, matching eve's own reference chat UI (deepseek-harness's
 * MessageIconActions): a small icon-button row under a settled message, negative-
 * margined so the icon glyph optically aligns with the text edge above it rather
 * than the button's own hit-target padding. Firefly_agent's API has no
 * message-branch/fork endpoint, so this starts with copy only — extensible the
 * same way theirs composes extra actions in.
 */
export function MessageActions({ text, className }: MessageActionsProps) {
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

    return (
        <div className={classNames('flex items-center gap-1', className)}>
            <Tooltip content={copied ? 'Copied' : 'Copy'} placement="bottom">
                <button
                    type="button"
                    aria-label={copied ? 'Copied' : 'Copy'}
                    className="rounded p-1.5 text-second hover:bg-lightBg hover:text-main"
                    onClick={handleCopy}
                >
                    {copied ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
                </button>
            </Tooltip>
        </div>
    );
}
