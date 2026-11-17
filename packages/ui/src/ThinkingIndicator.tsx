'use client';

import '#/ThinkingIndicator.css';

import { memo } from 'react';

export const ThinkingIndicator = memo(function ThinkingIndicator() {
    return (
        <div className="flex items-center py-2" aria-live="polite">
            <div className="thinking-indicator__dot" />
        </div>
    );
});
