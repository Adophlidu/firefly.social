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
        <section className={cn('flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-6 py-5', className)}>
            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
            {footer ? <div className="flex shrink-0 items-center gap-1 pt-5 text-xs text-second">{footer}</div> : null}
        </section>
    );
}
