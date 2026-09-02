'use client';

import { ToolFeedbackWindow } from '@dimensiondev/ui/ToolFeedbackWindow';
import { memo, useEffect, useState } from 'react';

import { catalogPart } from '#/components/catalog/product/chat/chatCatalogFixtures.js';

function noopRespond() {
    return;
}

const SWITCHING_PARTS = [
    catalogPart('catalog-window-switch-a', 'web_search', 'success'),
    catalogPart('catalog-window-switch-b', 'web_search', 'running'),
    { type: 'reasoning' as const, state: 'streaming', text: 'Need another lookup.' },
];

export const ToolFeedbackWindowSwitchingDemo = memo(function ToolFeedbackWindowSwitchingDemo() {
    const [index, setIndex] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setIndex((current) => (current + 1) % SWITCHING_PARTS.length);
        }, 1800);
        return () => clearInterval(timer);
    }, []);

    const part = SWITCHING_PARTS[index]!;

    return (
        <div className="w-full">
            <ToolFeedbackWindow part={part} interactive isStreaming onRespond={noopRespond} />
        </div>
    );
});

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
