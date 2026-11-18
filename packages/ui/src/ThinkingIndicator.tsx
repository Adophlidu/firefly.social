'use client';

import '#/ThinkingIndicator.css';

import { memo } from 'react';

/**
 * Same 24px height as ToolFeedbackWindow (`h-6`): in compact mode the two swap places
 * while a turn works, and any difference makes the transcript jump.
 */
export const ThinkingIndicator = memo(function ThinkingIndicator() {
    return (
        <div className="flex h-6 items-center" aria-live="polite">
            <div className="thinking-indicator__dot" />
        </div>
    );
});
