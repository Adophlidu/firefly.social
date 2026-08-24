'use client';

import { ToolFeedbackWindow } from '@dimensiondev/ui/ToolFeedbackWindow';
import { memo } from 'react';

import { catalogPart } from '#/components/catalog/chatCatalogFixtures.js';

function noopRespond() {
    return;
}

export const ToolFeedbackWindowRunningDemo = memo(function ToolFeedbackWindowRunningDemo() {
    return (
        <div className="w-full">
            <ToolFeedbackWindow
                part={catalogPart('catalog-window-running', 'web_search', 'running')}
                interactive
                isStreaming
                onRespond={noopRespond}
            />
        </div>
    );
});

export const ToolFeedbackWindowSettledDemo = memo(function ToolFeedbackWindowSettledDemo() {
    return (
        <div className="w-full">
            <ToolFeedbackWindow
                part={catalogPart('catalog-window-settled', 'crypto_quotes_latest', 'success')}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
        </div>
    );
});

export const ToolFeedbackWindowThinkingDemo = memo(function ToolFeedbackWindowThinkingDemo() {
    return (
        <div className="w-full">
            <ToolFeedbackWindow
                part={{ type: 'reasoning', state: 'streaming', text: 'Need another lookup.' }}
                interactive={false}
                isStreaming
                onRespond={noopRespond}
            />
        </div>
    );
});
