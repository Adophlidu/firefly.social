'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

import { IconButton } from '#/IconButton.js';
import { SNACKBAR_SURFACE_CLASS } from '#/Snackbar.js';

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
            className={cn(
                'relative flex w-[343px] cursor-pointer items-start gap-3 p-4',
                SNACKBAR_SURFACE_CLASS,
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
                <p className="truncate text-sm font-medium">{title}</p>
                <p className="text-second mt-1 line-clamp-2 text-sm">{body}</p>
            </div>
            <IconButton
                icon={CloseIcon}
                label={dismissLabel}
                size="sm"
                className="text-second hover:text-main absolute right-2 top-2"
                onClick={onClose}
            />
        </div>
    );
});
