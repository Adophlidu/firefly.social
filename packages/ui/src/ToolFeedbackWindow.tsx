'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { memo, useState } from 'react';

import type { ChatReasoningPart, ChatToolPart } from '#/chatToolTypes.js';
import { ToolCallCard } from '#/ToolCallCard.js';
import { TurnActivityRow } from '#/TurnActivityGroup.js';
import { isToolIncomplete } from '#/turnTimeline.js';

const PUSH_TRANSITION = { type: 'tween', duration: 0.32, ease: [0.4, 0, 0.2, 1] } as const;

function featuredSlideKey(part: ChatToolPart | ChatReasoningPart): string {
    return part.type === 'reasoning' ? 'reasoning' : part.toolCallId;
}

function ToolFeedbackLine({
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
    if (part.type === 'reasoning') {
        return (
            <TurnActivityRow
                kind="think"
                running={part.state === 'streaming'}
                count={1}
                fileCount={0}
                thinkEffort={null}
                durationMs={undefined}
                startMs={undefined}
            />
        );
    }

    return (
        <ToolCallCard
            part={part}
            interactive={interactive}
            isStreaming={isStreaming}
            showPreviewButton={false}
            summaryOnly
            previousFileContent={previousFileContent}
            onRespond={onRespond}
        />
    );
}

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
    const reduceMotion = useReducedMotion();
    const partKey = featuredSlideKey(part);
    // Each switch gets a fresh key: re-using one still exiting would reverse it back down.
    const [slide, setSlide] = useState({ partKey, generation: 0 });
    if (slide.partKey !== partKey) setSlide({ partKey, generation: slide.generation + 1 });
    const slideKey = `${partKey}:${slide.generation}`;
    const busy = part.type === 'reasoning' ? part.state === 'streaming' : isToolIncomplete(part);

    return (
        // h-6 matches ThinkingIndicator, which takes this window's place between steps.
        <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            aria-busy={busy}
            className="relative h-6 overflow-hidden"
        >
            <AnimatePresence initial={false}>
                <motion.div
                    key={slideKey}
                    className="absolute inset-x-0 top-0 w-full"
                    initial={reduceMotion ? false : { y: '100%' }}
                    animate={{ y: 0 }}
                    exit={reduceMotion ? undefined : { y: '-100%' }}
                    transition={reduceMotion ? { duration: 0 } : PUSH_TRANSITION}
                >
                    <ToolFeedbackLine
                        part={part}
                        interactive={interactive}
                        isStreaming={isStreaming}
                        previousFileContent={previousFileContent}
                        onRespond={onRespond}
                    />
                </motion.div>
            </AnimatePresence>
        </div>
    );
});
