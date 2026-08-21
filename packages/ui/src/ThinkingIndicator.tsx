import '#/ThinkingIndicator.css';

import { memo, type ReactNode } from 'react';

export const ThinkingIndicator = memo(function ThinkingIndicator({ label }: { label?: ReactNode }) {
    return (
        <div className="flex items-center gap-3 py-2" aria-live="polite">
            <div className="thinking-indicator__dot" />
            {label ? <span className="text-second text-sm">{label}</span> : null}
        </div>
    );
});
