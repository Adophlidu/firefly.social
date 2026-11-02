import { cn } from '@dimensiondev/utils/cn';
import type { ReactNode } from 'react';

/**
 * Chat settings content panel: the body scrolls; an optional footer stays pinned to
 * the bottom of the panel so short pages do not leave it floating under the content.
 */
export function ChatSettingsPanel({
    children,
    footer,
    className,
}: {
    children: ReactNode;
    footer?: ReactNode;
    className?: string;
}) {
    return (
        // Horizontal padding lives on the scroll body (and footer) so `-ml-2` back
        // buttons can sit in the padding instead of being clipped by overflow.
        <section className={cn('flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden py-5', className)}>
            <div className="min-h-0 flex-1 overflow-y-auto px-6">{children}</div>
            {footer ? (
                <div className="flex shrink-0 items-center gap-1 px-6 pt-5 text-xs text-second">{footer}</div>
            ) : null}
        </section>
    );
}
