'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

export interface ChatReadOnlyTipProps {
    /** Leading glyph, typically a 16–20px icon with `className="text-second"`. */
    icon?: ReactNode;
    /** Tip copy — the host owns i18n (`<Trans>` / string). */
    children: ReactNode;
    className?: string;
}

/**
 * One-line tip under a read-only chat thread (archived, Telegram, shared
 * snapshots). Presentational only — the host supplies the copy (and optional
 * icon). Not a card / well.
 */
export const ChatReadOnlyTip = memo(function ChatReadOnlyTip({ icon, children, className }: ChatReadOnlyTipProps) {
    return (
        <div
            className={cn(
                'text-second text-caption flex max-w-2xl items-center justify-center gap-1.5 text-center',
                className,
            )}
        >
            {icon ? <span className="inline-flex shrink-0">{icon}</span> : null}
            <p>{children}</p>
        </div>
    );
});
