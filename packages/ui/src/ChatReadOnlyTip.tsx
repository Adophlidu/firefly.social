'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

export interface ChatReadOnlyTipProps {
    /** Leading glyph, typically a 16–20px icon with `className="text-second"`. */
    icon?: ReactNode;
    /** Tip copy — the host owns i18n (`<Trans>` / string). */
    children: ReactNode;
    /** `warn` colours the copy `text-warn`, for a usage reminder. */
    tone?: 'default' | 'warn';
    /** Trailing slot after the copy, e.g. a dismiss `IconButton`. */
    action?: ReactNode;
    className?: string;
}

/**
 * One-line notice next to the chat composer: the tip under a read-only thread
 * (archived, Telegram, shared snapshots) or a usage reminder. Presentational
 * only — the host supplies the copy (and optional icon / action). Not a card / well.
 */
export const ChatReadOnlyTip = memo(function ChatReadOnlyTip({
    icon,
    children,
    tone = 'default',
    action,
    className,
}: ChatReadOnlyTipProps) {
    return (
        <div
            className={cn(
                'text-caption flex max-w-2xl items-center justify-center gap-1.5 text-center',
                tone === 'warn' ? 'text-warn' : 'text-second',
                className,
            )}
        >
            {icon ? <span className="inline-flex shrink-0">{icon}</span> : null}
            <p>{children}</p>
            {action ? <span className="inline-flex shrink-0">{action}</span> : null}
        </div>
    );
});
