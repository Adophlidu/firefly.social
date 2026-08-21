'use client';

import { MessageActions } from '@dimensiondev/ui/MessageActions';
import { ReasoningRow } from '@dimensiondev/ui/ReasoningRow';
import { Trans, useLingui } from '@lingui/react/macro';
import type { EveMessage } from 'eve/client';
import { memo } from 'react';

import { Markdown } from '#/components/Markdown.js';
import { ToolCallCard } from '#/components/ToolCallCard.js';
import { isQuestionInputPart } from '#/lib/resolveInputAnswer.js';

interface AssistantMessageProps {
    message: EveMessage;
    /** True when this is the latest message, so unanswered HITL cards can still collect a reply. */
    interactive: boolean;
    onRespond: (response: { requestId: string; optionId?: string; text?: string }) => void;
    onShare: () => void;
    /** Reload is only wired on the latest thread message. */
    onReload?: () => void;
}

/**
 * Renders one assistant turn part-by-part, in stream order — reasoning, then
 * tool calls, then the final text, composed together as they actually
 * happened rather than hidden behind a single collapsed summary. A response
 * actions row (reload, copy, share) sits under the settled turn, matching
 * eve's own reference chat UI (deepseek-harness's MessageIconActions).
 */
export const AssistantMessage = memo(function AssistantMessage({
    message,
    interactive,
    onRespond,
    onShare,
    onReload,
}: AssistantMessageProps) {
    const { t } = useLingui();
    const isStreaming = message.metadata?.status === 'streaming';
    const copyText = message.parts
        .filter((part) => part.type === 'text')
        .map((part) => part.text)
        .join('\n\n');
    const hasQuestion = message.parts.some((part) => part.type === 'dynamic-tool' && isQuestionInputPart(part));

    return (
        <div className="flex w-full min-w-0 flex-col text-base leading-7 text-main">
            <div className="flex flex-col gap-4">
                {message.parts.map((part, index) => {
                    switch (part.type) {
                        case 'text':
                            return part.text ? (
                                <Markdown key={index} streaming={part.state === 'streaming'}>
                                    {part.text}
                                </Markdown>
                            ) : null;
                        case 'reasoning':
                            return (
                                <ReasoningRow
                                    key={index}
                                    text={part.text}
                                    running={part.state === 'streaming'}
                                    runningLabel={t`Thinking…`}
                                    idleLabel={t`Thought`}
                                />
                            );
                        case 'dynamic-tool':
                            return (
                                <ToolCallCard
                                    key={part.toolCallId}
                                    part={part}
                                    interactive={interactive}
                                    isStreaming={isStreaming}
                                    onRespond={onRespond}
                                />
                            );
                        case 'authorization':
                            return (
                                <div key={index} className="flex flex-col gap-1.5">
                                    <div className="flex h-6 items-center gap-1.5">
                                        <span className="block size-2.5 shrink-0 rounded-full bg-warn" aria-hidden />
                                        <span className="text-xs text-second">{part.displayName}</span>
                                    </div>
                                    <p className="ml-[21px] text-xs text-second">{part.description}</p>
                                    {part.state === 'required' && part.authorization?.url ? (
                                        <a
                                            href={part.authorization.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="ml-[21px] inline-block w-fit rounded-full bg-main px-4 py-1.5 text-sm font-bold text-primaryBottom"
                                        >
                                            <Trans>Continue</Trans>
                                        </a>
                                    ) : null}
                                </div>
                            );
                        default:
                            return null;
                    }
                })}
            </div>
            {!isStreaming ? (
                <MessageActions
                    text={copyText}
                    copyLabel={t`Copy`}
                    copiedLabel={t`Copied`}
                    shareLabel={hasQuestion ? undefined : t`Share`}
                    reloadLabel={onReload ? t`Reload` : undefined}
                    onShare={hasQuestion ? undefined : onShare}
                    onReload={onReload}
                    className="-ml-1.5 mt-4"
                />
            ) : null}
        </div>
    );
});
