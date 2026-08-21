'use client';

import { MessageActions } from '@dimensiondev/ui/MessageActions';
import { Trans, useLingui } from '@lingui/react/macro';
import type { EveMessage, EveMessagePart, MessageStreamEvent } from 'eve/client';
import { memo, useMemo } from 'react';

import { Markdown } from '#/components/Markdown.js';
import { SandboxPreviewButton } from '#/components/SandboxPreviewButton.js';
import { ToolCallCard } from '#/components/ToolCallCard.js';
import { TurnActivityGroupRow, TurnActivityRow, WorkedKindSummary } from '#/components/TurnActivityGroup.js';
import { isQuestionInputPart } from '#/lib/resolveInputAnswer.js';
import { latestSandboxPreview } from '#/lib/sandboxPreview.js';
import { toolRowModel } from '#/lib/toolRowModel.js';
import { type ActivityGroup, buildTurnTimeline } from '#/lib/turnTimeline.js';

interface AssistantMessageProps {
    message: EveMessage;
    events?: readonly MessageStreamEvent[];
    /** True when this is the latest message, so unanswered HITL cards can still collect a reply. */
    interactive: boolean;
    onRespond: (response: { requestId: string; optionId?: string; text?: string }) => void;
    onShare: () => void;
    /** Reload is only wired on the latest thread message. */
    onReload?: () => void;
}

function ReasoningBody({ text }: { text: string }) {
    return (
        <div className="ml-[21px] mt-1 whitespace-pre-wrap rounded-xl border border-line bg-lightBg px-3 py-2.5 text-xs leading-5 text-second">
            {text}
        </div>
    );
}

/**
 * Renders one assistant turn as a collapsed activity timeline: reasoning and
 * tool calls stay in stream order, consecutive calls of the same kind fold
 * into Explore / Think / Edit rows, and once the reply starts those rows
 * collapse into a single Worked summary. HITL and text stay outside the fold.
 */
export const AssistantMessage = memo(function AssistantMessage({
    message,
    events,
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
    const timeline = useMemo(() => buildTurnTimeline(message, { events }), [message, events]);

    const renderStandalone = (part: EveMessagePart, index: number) => {
        switch (part.type) {
            case 'text':
                return part.text ? (
                    <Markdown key={index} streaming={part.state === 'streaming'}>
                        {part.text}
                    </Markdown>
                ) : null;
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
    };

    const renderGroupParts = (group: ActivityGroup) =>
        group.parts.map(({ part, index }) => {
            if (part.type === 'reasoning') {
                return part.text ? <ReasoningBody key={index} text={part.text} /> : null;
            }
            if (part.type === 'dynamic-tool') {
                return (
                    <ToolCallCard
                        key={part.toolCallId}
                        part={part}
                        interactive={interactive}
                        isStreaming={isStreaming}
                        showPreviewButton={false}
                        onRespond={onRespond}
                    />
                );
            }
            return null;
        });

    const previewTrailing = (parts: Iterable<EveMessagePart>) => {
        const preview = latestSandboxPreview(parts);
        if (!preview) return undefined;
        return (
            <SandboxPreviewButton
                preview={preview}
                title={toolRowModel('sandbox_preview', undefined, undefined, undefined).title}
                autoOpen={isStreaming}
            />
        );
    };

    return (
        <div className="flex w-full min-w-0 flex-col text-base leading-7 text-main">
            <div className="flex flex-col gap-4">
                {timeline.map((node, nodeIndex) => {
                    if (node.type === 'standalone') return renderStandalone(node.part, node.index);
                    if (node.type === 'group') {
                        return (
                            <TurnActivityGroupRow
                                key={`group:${nodeIndex}`}
                                group={node.group}
                                trailing={previewTrailing(node.group.parts.map(({ part }) => part))}
                            >
                                {renderGroupParts(node.group)}
                            </TurnActivityGroupRow>
                        );
                    }
                    return (
                        <TurnActivityRow
                            key={`worked:${nodeIndex}`}
                            kind="worked"
                            running={node.running}
                            count={node.groups.reduce((sum, group) => sum + group.count, 0)}
                            fileCount={0}
                            thinkEffort={null}
                            durationMs={node.durationMs}
                            startMs={node.startMs}
                            extra={<WorkedKindSummary groups={node.groups} />}
                            trailing={previewTrailing(
                                node.groups.flatMap((group) => group.parts.map(({ part }) => part)),
                            )}
                        >
                            {node.groups.map((group, groupIndex) => (
                                <TurnActivityGroupRow key={`worked-group:${groupIndex}`} group={group}>
                                    {renderGroupParts(group)}
                                </TurnActivityGroupRow>
                            ))}
                        </TurnActivityRow>
                    );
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
