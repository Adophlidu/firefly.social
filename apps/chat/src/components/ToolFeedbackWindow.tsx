'use client';

import type { EveDynamicToolPart } from 'eve/client';
import { memo } from 'react';

import { ToolCallCard } from '#/components/ToolCallCard.js';
import { isToolIncomplete } from '#/lib/turnTimeline.js';

export const ToolFeedbackWindow = memo(function ToolFeedbackWindow({
    part,
    interactive,
    isStreaming,
    previousFileContent,
    onRespond,
}: {
    part: EveDynamicToolPart;
    interactive: boolean;
    isStreaming: boolean;
    previousFileContent?: string | null;
    onRespond: (response: { requestId: string; optionId?: string; text?: string }) => void;
}) {
    return (
        <div role="status" aria-live="polite" aria-atomic="true" aria-busy={isToolIncomplete(part)}>
            <ToolCallCard
                key={part.toolCallId}
                part={part}
                interactive={interactive}
                isStreaming={isStreaming}
                showPreviewButton={false}
                summaryOnly
                previousFileContent={previousFileContent}
                onRespond={onRespond}
            />
        </div>
    );
});
