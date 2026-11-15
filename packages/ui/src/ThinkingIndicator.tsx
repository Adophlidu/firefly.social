'use client';

import '#/ThinkingIndicator.css';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

export const ThinkingIndicator = memo(function ThinkingIndicator() {
    return (
        <div className="flex items-center py-2" aria-live="polite">
            <div className="thinking-indicator__dot" />
        </div>
    );
});

/** "Thinking…" with a light sweeping across the glyphs, for the minimal reply activity. */
export const ThinkingShimmer = memo(function ThinkingShimmer() {
    return (
        <div className="flex items-center py-1" aria-live="polite">
            <span className="thinking-indicator__shimmer text-sm font-medium">
                <Trans>Thinking…</Trans>
            </span>
        </div>
    );
});
