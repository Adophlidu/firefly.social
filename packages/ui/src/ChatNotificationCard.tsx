'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo, type ReactNode } from 'react';

export interface ChatNotificationCardProps {
    /** Conversation name. */
    title: string;
    /** One-line preview of the reply; clamped to two lines. */
    body: string;
    /** Leading icon slot, e.g. an app avatar. */
    icon?: ReactNode;
    /** Accessible label for the dismiss control. */
    dismissLabel: string;
    /** Activate the card (click / Enter / Space) — typically opens the thread. */
    onOpen: () => void;
    onClose: () => void;
    className?: string;
}

/**
 * ChatGPT-style notification card: an app icon, the conversation name, and a
 * two-line reply preview, with a dismiss control. Presentational only — the
 * host wires navigation and dismissal.
 */
export const ChatNotificationCard = memo(function ChatNotificationCard({
    title,
    body,
    icon,
    dismissLabel,
    onOpen,
    onClose,
    className,
}: ChatNotificationCardProps) {
    return (
        <div
            role="button"
            tabIndex={0}
            className={classNames(
                'border-line bg-primaryBottom text-main shadow-popover relative flex w-[343px] cursor-pointer items-start gap-3 rounded-2xl border p-4',
                className,
            )}
            onClick={onOpen}
            onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                onOpen();
            }}
        >
            {icon ? <div className="mt-0.5 shrink-0">{icon}</div> : null}
            <div className="min-w-0 flex-1 pr-5">
                <p className="truncate text-sm font-bold">{title}</p>
                <p className="text-second mt-1 line-clamp-2 text-sm">{body}</p>
            </div>
            <button
                type="button"
                aria-label={dismissLabel}
                className="hover:bg-line absolute right-3 top-3 shrink-0 rounded p-0.5"
                onClick={(event) => {
                    event.stopPropagation();
                    onClose();
                }}
            >
                <CloseIcon width={16} height={16} />
            </button>
        </div>
    );
});
