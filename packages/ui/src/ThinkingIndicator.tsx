import '#/ThinkingIndicator.css';

import { memo } from 'react';

export const ThinkingIndicator = memo(function ThinkingIndicator() {
    return (
        <div className="flex items-center gap-3 py-2">
            <div className="thinking-indicator__dot bg-main size-3 rounded-full" />
        </div>
    );
});
