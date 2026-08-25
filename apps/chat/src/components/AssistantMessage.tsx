'use client';

import type { ChatMessage, ChatMessagePart, ChatStreamEvent } from '@dimensiondev/ui/chatToolTypes';
import { FollowupSuggestions } from '@dimensiondev/ui/FollowupSuggestions';
import { MessageActions } from '@dimensiondev/ui/MessageActions';
import { previousFileContent, writeTargetPath } from '@dimensiondev/ui/parseFileWrite';
import { ReasoningMarkdown } from '@dimensiondev/ui/ReasoningMarkdown';
import { isQuestionInputPart } from '@dimensiondev/ui/resolveInputAnswer';
import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';
import { ToolFeedbackWindow } from '@dimensiondev/ui/ToolFeedbackWindow';
import { toolRowModel } from '@dimensiondev/ui/toolRowModel';
import { TurnActivityGroupRow, TurnActivityRow } from '@dimensiondev/ui/TurnActivityGroup';
import {
    type ActivityGroup,
    buildTurnTimeline,
    LIVE_TOOL_WINDOW_ENABLED,
    type WorkedItem,
} from '@dimensiondev/ui/turnTimeline';
import { Trans, useLingui } from '@lingui/react/macro';
import type { EveMessage, MessageStreamEvent } from 'eve/client';
import { memo, type ReactNode, useMemo } from 'react';

import { Markdown } from '#/components/Markdown.js';
import { SandboxPreviewButton } from '#/components/SandboxPreviewButton.js';
import { useFollowupSuggestions } from '#/hooks/useFollowupSuggestions.js';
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
    /** eve's session id, for fetching follow-up suggestions. Null before the first reply names it. */
    sessionId?: string | null;
    /** Sends a follow-up chip as the next user message. Only wired on the latest thread message. */
    onSendFollowup?: (text: string) => void;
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

function assistantMessagePropsAreEqual(prev: AssistantMessageProps, next: AssistantMessageProps): boolean {
    if (
        prev.message !== next.message ||
        prev.interactive !== next.interactive ||
        prev.sessionId !== next.sessionId ||
        prev.onRespond !== next.onRespond ||
        prev.onShare !== next.onShare ||
        prev.onReload !== next.onReload ||
        prev.onSendFollowup !== next.onSendFollowup
    ) {
        return false;
    }
    // Settled turns keep a stable projection. Rebuilding their timeline on
    // every live token (new `events` / `thread` identities) is wasted work.
    if (next.message.metadata?.status === 'streaming') {
        return prev.events === next.events && prev.thread === next.thread;
    }
    return true;
}

/**
 * Renders one assistant turn as a collapsed activity timeline: reasoning and
 * tool calls stay in stream order, consecutive calls of the same kind fold
 * into Explore / Think / Edit rows, and a tool-call window stays open until
 * every call inside has settled and no further call will join. Reasoning
 * counts as a call, so it stays inside the window rather than splitting
 * it. Worked is that closed window — a HITL card splits two windows, and
 * non-tool content (the summary reply, or a completed turn) closes the
 * current one. The open window is one line and features the newest
 * incomplete tool, or Thinking… when reasoning is the live activity,
 * so later calls can still join. Under Worked, a
 * secondary group is only created when it merges two or more consecutive
 * calls of the same tool — a single tool row stays unwrapped so the nest
 * stays shallow. The same unwrap applies at the top level: one write is
 * the file card, not "Edit 1 file" around it. HITL and text stay outside
 * the fold.
 */
export const AssistantMessage = memo(function AssistantMessage({
    message,
    events,
    thread,
    interactive,
    onRespond,
    onShare,
    onReload,
    sessionId = null,
    onSendFollowup,
}: AssistantMessageProps) {
    const { t } = useLingui();
    const isStreaming = message.metadata?.status === 'streaming';
    // Only the latest, settled reply asks for suggestions — an older message
    // is never the thread's tail, and the server would just answer "pending".
    const followupSuggestions = useFollowupSuggestions(
        sessionId,
        message.id,
        interactive && !isStreaming && !!onSendFollowup,
    );
    const copyText = message.parts
        .filter((part) => part.type === 'text')
        .map((part) => part.text)
        .join('\n\n');
    const hasQuestion = message.parts.some((part) => part.type === 'dynamic-tool' && isQuestionInputPart(part));
    const timeline = useMemo(
        () =>
            buildTurnTimeline(message as ChatMessage, {
                events: events as readonly ChatStreamEvent[] | undefined,
                liveToolWindow: LIVE_TOOL_WINDOW_ENABLED,
            }),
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
            return hasVisibleText(part.text) ? (
                <ReasoningMarkdown key={index} className="mt-1" follow={part.state === 'streaming'}>
                    {part.text}
                </ReasoningMarkdown>
            ) : null;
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
            <TurnActivityGroupRow key={`worked-group:${itemIndex}`} group={item.group} defaultExpanded>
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
                                    defaultExpanded={node.group.kind === 'think' ? isStreaming : undefined}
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
            {!isStreaming && onSendFollowup ? (
                <FollowupSuggestions suggestions={followupSuggestions} onSelect={onSendFollowup} className="mt-3" />
            ) : null}
        </div>
    );
}, assistantMessagePropsAreEqual);
