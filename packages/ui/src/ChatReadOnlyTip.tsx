'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

export interface ChatReadOnlyTipProps {
    /** Leading glyph, typically a 20px icon with `className="text-second"`. */
    icon: ReactNode;
    /** Tip copy — the host owns i18n (`<Trans>` / string). */
    children: ReactNode;
    className?: string;
}

/**
 * Composer-slot tip for read-only chat surfaces (archived threads, Telegram
 * imports, shared snapshots). Presentational only — the host supplies the
 * icon and message.
 */
export const ChatReadOnlyTip = memo(function ChatReadOnlyTip({ icon, children, className }: ChatReadOnlyTipProps) {
    return (
        <div
            className={cn(
                'border-secondaryLine bg-lightBg flex w-full max-w-2xl flex-col items-center gap-2 rounded-3xl border px-5 py-6 text-center',
                className,
            )}
        >
            {icon}
            <p className="text-second text-sm">{children}</p>
        </div>
    );
});
