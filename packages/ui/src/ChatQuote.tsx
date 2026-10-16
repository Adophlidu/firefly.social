'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { CornerDownRightIcon } from '@dimensiondev/icons/CornerDownRightIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

interface ChatQuoteProps {
    text: string;
    /** Shows a remove button; the composer passes it, a sent message does not. */
    onRemove?: () => void;
    /** Makes the excerpt clickable, e.g. to jump to where it was quoted from. */
    onClick?: () => void;
    className?: string;
}

/** An excerpt of an assistant reply the user is asking about. */
export const ChatQuote = memo(function ChatQuote({ text, onRemove, onClick, className }: ChatQuoteProps) {
    const { t } = useLingui();
    const textClassName = classNames(
        'block min-w-0 whitespace-pre-wrap break-words [overflow-wrap:anywhere]',
        onRemove ? 'line-clamp-3' : 'line-clamp-2',
    );

    return (
        <div className={classNames('text-second flex min-w-0 items-start gap-2 text-sm leading-5', className)}>
            <CornerDownRightIcon width={16} height={16} className="mt-0.5 shrink-0" aria-hidden />
            {onClick ? (
                <button
                    type="button"
                    className="hover:text-main min-w-0 flex-1 text-left transition-colors"
                    onClick={onClick}
                >
                    <span className={textClassName}>{text}</span>
                </button>
            ) : (
                <p className={classNames(textClassName, 'flex-1')}>{text}</p>
            )}
            {onRemove ? (
                <button
                    type="button"
                    aria-label={t`Remove quote`}
                    className="text-second hover:text-main flex size-5 shrink-0 items-center justify-center rounded-full"
                    onClick={onRemove}
                >
                    <CloseIcon width={14} height={14} strokeWidth={2} />
                </button>
            ) : null}
        </div>
    );
});
