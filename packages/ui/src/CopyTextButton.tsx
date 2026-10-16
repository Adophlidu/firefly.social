'use client';

import { useCopyText } from '@dimensiondev/hooks/useCopyText';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CopyIcon } from '@dimensiondev/icons/CopyIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { Trans } from '@lingui/react/macro';
import type { TippyProps } from '@tippyjs/react';
import type { HTMLProps } from 'react';

export interface CopyTextButtonProps extends HTMLProps<HTMLButtonElement> {
    text: string;
    tooltipProps?: Partial<TippyProps>;
    size?: number;
    /** Called with the copied text right after it's written to the clipboard. */
    onCopied?: (text: string) => void;
}

export function CopyTextButton({ text, tooltipProps, size = 14, onCopied, ...rest }: CopyTextButtonProps) {
    const [copied, handleCopy] = useCopyText(text);

    return (
        <Tooltip
            content={copied ? <Trans>Copied</Trans> : <Trans>Copy</Trans>}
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
                    handleCopy();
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
