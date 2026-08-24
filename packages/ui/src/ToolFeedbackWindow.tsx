'use client';

import { memo } from 'react';

import type { ChatReasoningPart, ChatToolPart } from '#/chatToolTypes.js';
import { ToolCallCard } from '#/ToolCallCard.js';
import { TurnActivityRow } from '#/TurnActivityGroup.js';
import { isToolIncomplete } from '#/turnTimeline.js';

export const ToolFeedbackWindow = memo(function ToolFeedbackWindow({
    part,
    interactive,
    isStreaming,
    previousFileContent,
    onRespond,
}: {
    part: ChatToolPart | ChatReasoningPart;
    interactive: boolean;
    isStreaming: boolean;
    previousFileContent?: string | null;
    onRespond: (response: { requestId: string; optionId?: string; text?: string }) => void;
}) {
    const busy = part.type === 'reasoning' ? part.state === 'streaming' : isToolIncomplete(part);

    return (
        <div role="status" aria-live="polite" aria-atomic="true" aria-busy={busy}>
            {part.type === 'reasoning' ? (
                <TurnActivityRow
                    kind="think"
                    running={part.state === 'streaming'}
                    count={1}
                    fileCount={0}
                    thinkEffort={null}
                    durationMs={undefined}
                    startMs={undefined}
                />
            ) : (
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
            )}
        </div>
    );
});
