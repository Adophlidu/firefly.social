import type { ReactNode } from 'react';

/** A ChatSettingsModal line: label (and optional description) on the left, value or control on the right. */
export function ChatSettingsRow({
    label,
    description,
    children,
}: {
    label: ReactNode;
    description?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex min-w-0 flex-col gap-1">
                <span className="text-medium text-main">{label}</span>
                {description ? <span className="text-sm text-second">{description}</span> : null}
            </div>
            <div className="flex shrink-0 items-center">{children}</div>
        </div>
    );
}
