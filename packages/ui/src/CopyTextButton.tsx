'use client';

import CheckIcon from '@dimensiondev/assets/check.svg';
import CopyIcon from '@dimensiondev/assets/copy.svg';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import type { TippyProps } from '@tippyjs/react';
import { type HTMLProps, type ReactNode, useEffect, useRef, useState } from 'react';

export interface CopyTextButtonProps extends HTMLProps<HTMLButtonElement> {
    text: string;
    tooltipProps?: Partial<TippyProps>;
    size?: number;
    copyTooltip?: ReactNode;
    copiedTooltip?: ReactNode;
    /** Called with the copied text right after it's written to the clipboard. */
    onCopied?: (text: string) => void;
}

export function CopyTextButton({
    text,
    tooltipProps,
    size = 14,
    copyTooltip,
    copiedTooltip,
    onCopied,
    ...rest
}: CopyTextButtonProps) {
    const [copied, setCopied] = useState(false);
    const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

    useEffect(() => () => clearTimeout(timerRef.current), []);

    return (
        <Tooltip
            content={copied ? copiedTooltip : copyTooltip}
            placement="top"
            hideOnClick={false}
            interactive
            {...tooltipProps}
        >
            <button
                {...rest}
                type="button"
                onClick={(e) => {
                    rest.onClick?.(e);
                    void navigator.clipboard.writeText(text);
                    setCopied(true);
                    clearTimeout(timerRef.current);
                    timerRef.current = setTimeout(setCopied, 1500, false);
                    onCopied?.(text);
                }}
            >
                {copied ? (
                    <CheckIcon width={size} height={size} className="text-highlight" />
                ) : (
                    <CopyIcon width={size} height={size} />
                )}
            </button>
        </Tooltip>
    );
}
