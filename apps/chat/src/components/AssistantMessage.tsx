'use client';

import type { ChatMessage, ChatMessagePart, ChatStreamEvent } from '@dimensiondev/ui/chatToolTypes';
import { MessageActions } from '@dimensiondev/ui/MessageActions';
import { previousFileContent, writeTargetPath } from '@dimensiondev/ui/parseFileWrite';
import { isQuestionInputPart } from '@dimensiondev/ui/resolveInputAnswer';
import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';
import { ToolFeedbackWindow } from '@dimensiondev/ui/ToolFeedbackWindow';
import { toolRowModel } from '@dimensiondev/ui/toolRowModel';
import { TurnActivityGroupRow, TurnActivityRow } from '@dimensiondev/ui/TurnActivityGroup';
import { type ActivityGroup, buildTurnTimeline, type WorkedItem } from '@dimensiondev/ui/turnTimeline';
import { Trans, useLingui } from '@lingui/react/macro';
import type { EveMessage, MessageStreamEvent } from 'eve/client';
import { memo, type ReactNode, useMemo } from 'react';

import { Markdown } from '#/components/Markdown.js';
import { SandboxPreviewButton } from '#/components/SandboxPreviewButton.js';
import { extractSandboxPreview, latestSandboxPreview } from '#/lib/sandboxPreview.js';
import { hasVisibleText } from '#/lib/turnActivity.js';

interface AssistantMessageProps {
    message: EveMessage;
    events?: readonly MessageStreamEvent[];
    /** Thread messages, used to diff a write against the previous version of the file. */
    thread?: readonly EveMessage[];
    /** True when this is the latest message, so unanswered HITL cards can still collect a reply. */
    interactive: boolean;
    onRespond: (response: { requestId: string; optionId?: string; text?: string }) => void;
    onShare: () => void;
    /** Reload is only wired on the latest thread message. */
    onReload?: () => void;
}

function workedParts(items: readonly WorkedItem[]): ChatMessagePart[] {
    return items.flatMap((item) => (item.type === 'group' ? item.group.parts.map(({ part }) => part) : [item.part]));
}

function workedCount(items: readonly WorkedItem[]): number {
    let count = 0;
    for (const item of items) {
        count += item.type === 'group' ? item.group.count : 1;
    }

    return count;
}

function ReasoningBody({ text }: { text: string }) {
    return (
        <div className="ml-[21px] mt-1 whitespace-pre-wrap rounded-xl border border-secondaryLine bg-lightBg px-3 py-2.5 text-xs leading-5 text-second">
            {text}
        </div>
    );
}

/**
 * Renders one assistant turn as a collapsed activity timeline: reasoning and
 * tool calls stay in stream order, consecutive calls of the same kind fold
 * into Explore / Think / Edit rows, and a tool-call window stays open until
 * every call inside has settled and no further call will join. Worked is
 * that closed window — a HITL card splits two windows, and non-tool
 * content (the summary reply, or a completed turn) closes the current
 * one. The open window is
 * one line and features the newest incomplete call so later tools can
 * still join. Under Worked, a secondary group is only created when it
 * merges two or more consecutive calls of the same tool — a single tool
 * row stays unwrapped so the nest stays shallow. The same unwrap applies
 * at the top level: one write is the file card, not "Edit 1 file" around
 * it. HITL and text stay outside the fold.
 */
export const AssistantMessage = memo(function AssistantMessage({
    message,
    events,
    thread,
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
    const timeline = useMemo(
        () => buildTurnTimeline(message as ChatMessage, { events: events as readonly ChatStreamEvent[] | undefined }),
        [message, events],
    );
    const fileThread = thread ?? [message];

    const priorFileContent = (part: ChatMessagePart, index: number) => {
        if (part.type !== 'dynamic-tool' || part.toolName !== 'write_file') return null;
        const path = writeTargetPath(part.input, part.state === 'output-available' ? part.output : undefined);
        if (!path) return null;
        return previousFileContent(fileThread, message.id, index, path);
    };

    const previewButtonFor = (part: ChatMessagePart): ReactNode => {
        if (part.type !== 'dynamic-tool' || part.state !== 'output-available') return undefined;
        const preview = extractSandboxPreview(part.toolName, part.output);
        if (!preview) return undefined;
        return (
            <SandboxPreviewButton
                preview={preview}
                title={toolRowModel(part.toolName, part.input, undefined, undefined).title}
                autoOpen={isStreaming}
            />
        );
    };

    const renderStandalone = (part: ChatMessagePart, index: number) => {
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
                        previousFileContent={priorFileContent(part, index)}
                        previewButton={previewButtonFor(part)}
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

    const renderActivityPart = (part: ChatMessagePart, index: number) => {
        if (part.type === 'reasoning') {
            return hasVisibleText(part.text) ? <ReasoningBody key={index} text={part.text} /> : null;
        }
        if (part.type === 'dynamic-tool') {
            return (
                <ToolCallCard
                    key={part.toolCallId}
                    part={part}
                    interactive={interactive}
                    isStreaming={isStreaming}
                    showPreviewButton={false}
                    previousFileContent={priorFileContent(part, index)}
                    onRespond={onRespond}
                />
            );
        }
        return null;
    };

    const renderGroupParts = (group: ActivityGroup) =>
        group.parts.map(({ part, index }) => renderActivityPart(part, index));

    const renderWorkedItem = (item: WorkedItem, itemIndex: number) => {
        if (item.type === 'part') return renderActivityPart(item.part, item.index);
        return (
            <TurnActivityGroupRow key={`worked-group:${itemIndex}`} group={item.group}>
                {renderGroupParts(item.group)}
            </TurnActivityGroupRow>
        );
    };

    const previewTrailing = (parts: Iterable<ChatMessagePart>) => {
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
                    switch (node.type) {
                        case 'standalone':
                            return renderStandalone(node.part, node.index);
                        case 'group':
                            return (
                                <TurnActivityGroupRow
                                    key={`group:${nodeIndex}`}
                                    group={node.group}
                                    trailing={previewTrailing(node.group.parts.map(({ part }) => part))}
                                >
                                    {renderGroupParts(node.group)}
                                </TurnActivityGroupRow>
                            );
                        case 'tool-window':
                            return (
                                <ToolFeedbackWindow
                                    key={`tool-window:${node.parts[0]?.index ?? nodeIndex}`}
                                    part={node.featured.part}
                                    interactive={interactive}
                                    isStreaming={isStreaming}
                                    previousFileContent={priorFileContent(node.featured.part, node.featured.index)}
                                    onRespond={onRespond}
                                />
                            );
                        case 'worked':
                            return (
                                <TurnActivityRow
                                    key={`worked:${nodeIndex}`}
                                    kind="worked"
                                    running={node.running}
                                    count={workedCount(node.items)}
                                    fileCount={0}
                                    thinkEffort={null}
                                    durationMs={node.durationMs}
                                    startMs={node.startMs}
                                    expandAll={node.items.some((item) => item.type === 'group')}
                                    trailing={previewTrailing(workedParts(node.items))}
                                >
                                    {node.items.map((item, itemIndex) => renderWorkedItem(item, itemIndex))}
                                </TurnActivityRow>
                            );
                        default: {
                            const _exhaustive: never = node;
                            return _exhaustive;
                        }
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
