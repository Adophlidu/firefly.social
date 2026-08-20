'use client';

import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { CheckIcon } from '@heroicons/react/24/outline';
import { memo, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';

import css from '#/components/CodeBlock.module.css';
import { CopyIcon } from '#/components/CopyIcon.js';

interface CodeBlockProps {
    /** Source text used as the clipboard fallback when the DOM pre is missing. */
    code: string;
    /** Fence info-string language id; omitted while streaming or when unlabeled. */
    lang?: string;
    /** The fenced `<code>` tree (plain or highlight.js spans). */
    children: ReactNode;
}

export const CodeBlock = memo(function CodeBlock({ code, lang, children }: CodeBlockProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const [copied, setCopied] = useState(false);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(
        () => () => {
            if (timerRef.current !== null) clearTimeout(timerRef.current);
        },
        [],
    );

    const handleCopy = useCallback(() => {
        if (copied) return;
        const text = rootRef.current?.querySelector('pre')?.textContent ?? code;
        void navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            timerRef.current = setTimeout(() => setCopied(false), 1000);
        });
    }, [code, copied]);

    return (
        <div ref={rootRef} className={classNames(css.block, 'md-code-block')}>
            <div className={css.bannerWrap}>
                <div className={css.banner}>
                    <div className={css.infostring}>{lang ?? ''}</div>
                    <div className={css.action}>
                        <Tooltip content={copied ? 'Copied' : 'Copy'} placement="bottom">
                            <button
                                type="button"
                                aria-label={copied ? 'Copied' : 'Copy'}
                                className={css.copyButton}
                                onClick={handleCopy}
                            >
                                {copied ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
                            </button>
                        </Tooltip>
                    </div>
                </div>
            </div>
            <pre>{children}</pre>
        </div>
    );
});
