'use client';

import { useLingui } from '@lingui/react/macro';
import { Fragment, memo, type ReactNode, useMemo } from 'react';

import { AuthorizationCard } from '#/AuthorizationCard.js';
import type { ChatMessage, ChatMessagePart, ChatStreamEvent } from '#/chatToolTypes.js';
import { hasVisibleText } from '#/chatToolTypes.js';
import { partsHaveClientTool, stripFireflyUiComments } from '#/fireflyUi.js';
import { FollowupSuggestions } from '#/FollowupSuggestions.js';
import { Markdown, type MarkdownProps } from '#/Markdown.js';
import { MessageActions } from '#/MessageActions.js';
import { previousFileContent, writeTargetPath } from '#/parseFileWrite.js';
import { ReasoningMarkdown } from '#/ReasoningMarkdown.js';
import { isQuestionInputPart } from '#/resolveInputAnswer.js';
import { citationTurnsFromParts, rewriteSearchCitations } from '#/searchCitations.js';
import { ToolCallCard } from '#/ToolCallCard.js';
import { TurnActivityGroupRow, TurnActivityRow } from '#/TurnActivityGroup.js';
import { type ActivityGroup, buildTurnTimeline, isToolSubgroup, type WorkedItem } from '#/turnTimeline.js';

export interface AssistantMessageProps {
    message: ChatMessage;
    events?: readonly ChatStreamEvent[];
    /** Thread messages, used to diff a write against the previous version of the file. */
    thread?: readonly ChatMessage[];
    /** True when this is the latest message, so unanswered HITL cards can still collect a reply. */
    interactive: boolean;
    onRespond: (response: { requestId: string; optionId?: string; text?: string }) => void;
    onShare?: () => void;
    /** True while this turn's share link is being created. */
    shareLoading?: boolean;
    /** Disables share without a spinner (e.g. another share is already in flight). */
    shareDisabled?: boolean;
    /** Reload is only wired on the latest thread message. */
    onReload?: () => void;
    /** Sends a follow-up chip as the next user message. Only wired on the latest thread message. */
    onSendFollowup?: (text: string) => void;
    /** Opens the app's credential form from a bind card. See {@link AuthorizationCard}. */
    onBindCredential?: (name: string, resumeCallback: string | undefined) => void;
    /** Suggested follow-ups under a settled reply. Nothing renders when empty. */
    followupSuggestions?: readonly string[];
    /** Override the default markdown link. */
    LinkComponent?: MarkdownProps['LinkComponent'];
    /** Host-owned client-tool cards (sandbox open/download). */
    renderClientTool?: MarkdownProps['renderClientTool'];
    renderPreviewButton?: (part: ChatMessagePart) => ReactNode;
    renderPreviewTrailing?: (parts: Iterable<ChatMessagePart>) => ReactNode;
    /** Leftover sandbox card after the first text when the agent omitted a client-tool comment. */
    renderPreviewCard?: (parts: Iterable<ChatMessagePart>) => ReactNode;
    /**
     * Shared snapshots: drop every reasoning part and the Worked / Think
     * activity chrome. Tool result cards still render without those wrappers.
     */
    hideActivityChrome?: boolean;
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
        prev.onRespond !== next.onRespond ||
        prev.onShare !== next.onShare ||
        prev.shareLoading !== next.shareLoading ||
        prev.shareDisabled !== next.shareDisabled ||
        prev.onReload !== next.onReload ||
        prev.onSendFollowup !== next.onSendFollowup ||
        prev.onBindCredential !== next.onBindCredential ||
        prev.followupSuggestions !== next.followupSuggestions ||
        prev.LinkComponent !== next.LinkComponent ||
        prev.renderClientTool !== next.renderClientTool ||
        prev.renderPreviewButton !== next.renderPreviewButton ||
        prev.renderPreviewTrailing !== next.renderPreviewTrailing ||
        prev.renderPreviewCard !== next.renderPreviewCard ||
        prev.hideActivityChrome !== next.hideActivityChrome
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
 * into Explore / Think / Edit rows. Worked wraps a closed mixed run. Under
 * Worked, a subgroup is only created when it merges two or more consecutive
 * calls of the same tool. Expanding that subgroup lists every call. A single
 * tool row stays unwrapped so the nest stays shallow. File
 * writes and bash never nest: each write is the file card and each bash is
 * the command card, not "Edit N files" / "Ran N commands" around them. HITL
 * and text stay outside the fold.
 */
export const AssistantMessage = memo(function AssistantMessage({
    message,
    events,
    thread,
    interactive,
    onRespond,
    onShare,
    shareLoading = false,
    shareDisabled = false,
    onReload,
    onSendFollowup,
    onBindCredential,
    followupSuggestions = [],
    LinkComponent,
    renderClientTool,
    renderPreviewButton,
    renderPreviewTrailing,
    renderPreviewCard,
    hideActivityChrome = false,
}: AssistantMessageProps) {
    const { t } = useLingui();
    const isStreaming = message.metadata?.status === 'streaming';
    // Shared views must not surface model reasoning at all — strip it before
    // the timeline so Think / Worked rows never form around it.
    const displayMessage = useMemo((): ChatMessage => {
        if (!hideActivityChrome) return message;
        const parts = message.parts.filter((part) => part.type !== 'reasoning');
        return parts.length === message.parts.length ? message : { ...message, parts };
    }, [hideActivityChrome, message]);
    const citationTurns = useMemo(() => citationTurnsFromParts(displayMessage.parts), [displayMessage.parts]);
    const copyText = stripFireflyUiComments(
        rewriteSearchCitations(
            displayMessage.parts
                .filter((part) => part.type === 'text')
                .map((part) => part.text)
                .join('\n\n'),
            citationTurns,
        ).text,
    );
    const hasQuestion = displayMessage.parts.some((part) => part.type === 'dynamic-tool' && isQuestionInputPart(part));
    const timeline = useMemo(() => buildTurnTimeline(displayMessage, { events }), [displayMessage, events]);
    const fileThread = thread ?? [displayMessage];
    const previewCard = partsHaveClientTool(displayMessage.parts, '@firefly/sandbox-preview')
        ? undefined
        : renderPreviewCard?.(displayMessage.parts);
    let previewCardPlaced = false;

    const priorFileContent = (part: ChatMessagePart, index: number) => {
        if (part.type !== 'dynamic-tool' || part.toolName !== 'write_file') return null;
        const path = writeTargetPath(part.input, part.state === 'output-available' ? part.output : undefined);
        if (!path) return null;
        return previousFileContent(fileThread, message.id, index, path);
    };

    const renderStandalone = (part: ChatMessagePart, index: number) => {
        switch (part.type) {
            case 'text':
                // `data-assistant-reply` marks the reply text, the only part a host may quote.
                return part.text ? (
                    <div key={index} data-assistant-reply="">
                        <Markdown
                            streaming={part.state === 'streaming'}
                            LinkComponent={LinkComponent}
                            citationTurns={citationTurns}
                            renderClientTool={renderClientTool}
                            fireflyLinks
                        >
                            {part.text}
                        </Markdown>
                    </div>
                ) : null;
            case 'dynamic-tool':
                return (
                    <ToolCallCard
                        key={part.toolCallId}
                        part={part}
                        interactive={interactive}
                        isStreaming={isStreaming}
                        previousFileContent={priorFileContent(part, index)}
                        previewButton={renderPreviewButton?.(part)}
                        onRespond={onRespond}
                    />
                );
            case 'authorization':
                return <AuthorizationCard key={index} part={part} onBindCredential={onBindCredential} />;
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

    const renderGrouped = (
        group: ActivityGroup,
        key: string,
        options?: { defaultExpanded?: boolean; trailing?: ReactNode },
    ) => {
        const liveSubgroup = isToolSubgroup(group) && group.running;
        return (
            <TurnActivityGroupRow
                key={key}
                group={group}
                defaultExpanded={liveSubgroup ? true : options?.defaultExpanded}
                trailing={options?.trailing}
            >
                {renderGroupParts(group)}
            </TurnActivityGroupRow>
        );
    };

    const renderWorkedItem = (item: WorkedItem, itemIndex: number) => {
        if (item.type === 'part') return renderActivityPart(item.part, item.index);
        return renderGrouped(item.group, `worked-group:${itemIndex}`, {
            defaultExpanded: item.group.kind === 'think' ? undefined : true,
        });
    };

    return (
        <div className="text-main flex w-full min-w-0 flex-col text-base leading-7">
            <div className="flex flex-col gap-4">
                {timeline.map((node, nodeIndex) => {
                    switch (node.type) {
                        case 'standalone':
                            if (node.part.type === 'text' && previewCard && !previewCardPlaced) {
                                previewCardPlaced = true;
                                return (
                                    <div key={node.index} className="flex flex-col gap-4">
                                        {renderStandalone(node.part, node.index)}
                                        {previewCard}
                                    </div>
                                );
                            }
                            return renderStandalone(node.part, node.index);
                        case 'group':
                            if (hideActivityChrome) {
                                if (node.group.kind === 'think') return null;
                                return <Fragment key={`group:${nodeIndex}`}>{renderGroupParts(node.group)}</Fragment>;
                            }
                            return renderGrouped(node.group, `group:${nodeIndex}`, {
                                defaultExpanded: node.group.kind === 'think' ? isStreaming : undefined,
                                trailing: renderPreviewTrailing?.(node.group.parts.map(({ part }) => part)),
                            });
                        case 'worked':
                            if (hideActivityChrome) {
                                return (
                                    <Fragment key={`worked:${nodeIndex}`}>
                                        {node.items.map((item, itemIndex) => {
                                            if (item.type === 'part') {
                                                if (item.part.type === 'reasoning') return null;
                                                return renderActivityPart(item.part, item.index);
                                            }
                                            if (item.group.kind === 'think') return null;
                                            return (
                                                <Fragment key={`worked-group:${itemIndex}`}>
                                                    {renderGroupParts(item.group)}
                                                </Fragment>
                                            );
                                        })}
                                    </Fragment>
                                );
                            }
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
                                    trailing={renderPreviewTrailing?.(workedParts(node.items))}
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
                {!previewCardPlaced ? previewCard : null}
            </div>
            {!isStreaming ? (
                <MessageActions
                    text={copyText}
                    copyLabel={t`Copy`}
                    copiedLabel={t`Copied`}
                    shareLabel={hasQuestion ? undefined : t`Share`}
                    shareLoading={shareLoading}
                    shareDisabled={shareDisabled}
                    reloadLabel={onReload ? t`Reload` : undefined}
                    likeLabel={t`Good response`}
                    dislikeLabel={t`Bad response`}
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
