'use client';

import '#/CodeBlock.css';
import '#/Highlight.css';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CodeIcon } from '@dimensiondev/icons/CodeIcon';
import { CopyIcon } from '@dimensiondev/icons/CopyIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { memo, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';

export interface CodeBlockProps {
    /** Source text used as the clipboard fallback when the DOM pre is missing. */
    code: string;
    /** Fence info-string language id; omitted while streaming or when unlabeled. */
    lang?: string;
    copyLabel: string;
    copiedLabel: string;
    /** The fenced `<code>` tree (plain or highlight.js spans). */
    children: ReactNode;
}

export const CodeBlock = memo(function CodeBlock({ code, lang, copyLabel, copiedLabel, children }: CodeBlockProps) {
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

    const statusLabel = copied ? copiedLabel : copyLabel;

    return (
        <div ref={rootRef} className="code-block md-code-block">
            <div className="code-block__banner-wrap">
                <div className="code-block__banner">
                    <div className="code-block__infostring">
                        {lang ? (
                            <>
                                <CodeIcon width={14} height={14} aria-hidden />
                                <span>{lang}</span>
                            </>
                        ) : null}
                    </div>
                    <div className="code-block__action">
                        <Tooltip content={statusLabel} placement="bottom">
                            <button
                                type="button"
                                aria-label={statusLabel}
                                className="code-block__copy-button"
                                onClick={handleCopy}
                            >
                                {copied ? (
                                    <CheckIcon width={14} height={14} className="text-success" />
                                ) : (
                                    <CopyIcon width={14} height={14} />
                                )}
                            </button>
                        </Tooltip>
                    </div>
                </div>
            </div>
            <pre>{children}</pre>
        </div>
    );
});
