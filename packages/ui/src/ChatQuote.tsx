'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { ArrowTurnDownRightIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

interface ChatQuoteProps {
    text: string;
    /** Shows a remove button; the composer passes it, a sent message does not. */
    onRemove?: () => void;
    className?: string;
}

/** An excerpt of an assistant reply the user is asking about. */
export const ChatQuote = memo(function ChatQuote({ text, onRemove, className }: ChatQuoteProps) {
    const { t } = useLingui();

    return (
        <div className={classNames('text-second flex min-w-0 items-start gap-2 text-sm leading-5', className)}>
            <ArrowTurnDownRightIcon width={16} height={16} className="mt-0.5 shrink-0" aria-hidden />
            <p
                className={classNames(
                    'min-w-0 flex-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere]',
                    onRemove ? 'line-clamp-3' : 'line-clamp-2',
                )}
            >
                {text}
            </p>
            {onRemove ? (
                <button
                    type="button"
                    aria-label={t`Remove quote`}
                    className="text-second hover:text-main flex size-5 shrink-0 items-center justify-center rounded-full"
                    onClick={onRemove}
                >
                    <XMarkIcon width={14} height={14} strokeWidth={2} />
                </button>
            ) : null}
        </div>
    );
});
