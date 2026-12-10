'use client';

import type { ChatReplyActivity } from '@dimensiondev/utils/chatPreferences';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, useCallback, useMemo } from 'react';

import { AuthorizationCard } from '#/AuthorizationCard.js';
import type { ChatMessage, ChatMessagePart, ChatStreamEvent } from '#/chatToolTypes.js';
import { hasVisibleText } from '#/chatToolTypes.js';
import { partsHaveClientTool, stripFireflyUiComments } from '#/fireflyUi.js';
import { FollowupSuggestions } from '#/FollowupSuggestions.js';
import { Markdown, type MarkdownProps } from '#/Markdown.js';
import { collectMarketCharts } from '#/marketChart.js';
import { MarketChartCard } from '#/MarketChartCard.js';
import { MessageActions, type MessageFeedback } from '#/MessageActions.js';
import { collectMessageSources, type MessageSource } from '#/messageSources.js';
import { isMinimalVisiblePart, minimalWindowPart } from '#/minimalActivity.js';
import { OpenUiReply } from '#/openui/OpenUiReply.js';
import { isOpenUiReply, openUiCallsComponent, stripOpenUiBlocks } from '#/openui/splitOpenUiBlocks.js';
import { previousFileContent, writeTargetPath } from '#/parseFileWrite.js';
import { ReasoningMarkdown } from '#/ReasoningMarkdown.js';
import { isQuestionInputPart } from '#/resolveInputAnswer.js';
import { citationTurnsFromParts, rewriteSearchCitations } from '#/searchCitations.js';
import { ToolCallCard } from '#/ToolCallCard.js';
import { ToolFeedbackWindow } from '#/ToolFeedbackWindow.js';
import type { StreamFailure } from '#/turnActivity.js';
import { TurnActivityGroupRow, TurnActivityRow } from '#/TurnActivityGroup.js';
import { TurnFailureNotice } from '#/TurnFailureNotice.js';
import {
    type ActivityGroup,
    buildTurnTimeline,
    featuredToolPart,
    isToolSubgroup,
    type TimelineNode,
    type WorkedItem,
} from '#/turnTimeline.js';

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
    /** This reply's rating. */
    feedback?: MessageFeedback | null;
    /** Rates the reply; the like/dislike buttons show only when this is given. */
    onFeedback?: (feedback: MessageFeedback | null) => void;
    /** Confirmed dislike reason; host PUTs dislike + comment once. Opening the menu alone does not rate. */
    onFeedbackComment?: (comment: string) => void;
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
    /** Cards for files the agent saved this turn, placed with the preview card after the first text. */
    renderFileCards?: (parts: Iterable<ChatMessagePart>) => ReactNode;
    /**
     * Shared snapshots: drop reasoning and tool-call activity so only the
     * reply text (and any embedded client-tool cards in markdown) remain.
     */
    hideActivityChrome?: boolean;
    /**
     * `minimal` drops reasoning and the tool calls that do not wait on the user, so no activity row
     * or Worked forms: an open run shows its newest call in a one-line window, and a closed one goes.
     * `compact` rolls a live run through that window until it folds into Worked; `detailed` lists it inline.
     */
    replyActivity?: ChatReplyActivity;
    /**
     * False leaves OpenUI replies to OpenUI (the OpenUI format with Firefly cards switched off):
     * no Firefly cards in them, and no chart, preview or file cards appended under any reply.
     */
    fireflyCards?: boolean;
    /** Drop the `window` line while the host's thinking indicator waits on the next step in its place. */
    yieldToolWindow?: boolean;
    /** When the reply finished; shown as the read-only first row of the ⋯ menu. */
    time?: { label: string; dateTime: string };
    /** Opens the host's sources panel. The ⋯ menu offers it only when the reply has links. */
    onViewSources?: (sources: readonly MessageSource[]) => void;
    /** Why this turn failed; shown under the reply body, above the actions. Hides follow-ups. */
    failure?: StreamFailure | null;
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
        prev.feedback !== next.feedback ||
        prev.onFeedback !== next.onFeedback ||
        prev.onFeedbackComment !== next.onFeedbackComment ||
        prev.onSendFollowup !== next.onSendFollowup ||
        prev.onBindCredential !== next.onBindCredential ||
        prev.followupSuggestions !== next.followupSuggestions ||
        prev.LinkComponent !== next.LinkComponent ||
        prev.renderClientTool !== next.renderClientTool ||
        prev.renderPreviewButton !== next.renderPreviewButton ||
        prev.renderPreviewTrailing !== next.renderPreviewTrailing ||
        prev.renderPreviewCard !== next.renderPreviewCard ||
        prev.renderFileCards !== next.renderFileCards ||
        prev.hideActivityChrome !== next.hideActivityChrome ||
        prev.replyActivity !== next.replyActivity ||
        prev.yieldToolWindow !== next.yieldToolWindow ||
        prev.fireflyCards !== next.fireflyCards ||
        prev.time?.label !== next.time?.label ||
        prev.time?.dateTime !== next.time?.dateTime ||
        prev.onViewSources !== next.onViewSources ||
        prev.failure !== next.failure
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
 * A reply names its own format: one that carries an OpenUI program is rendered
 * by the OpenUI pipeline, anything else by the markdown one. Reading it off the
 * text keeps old threads right after the user switches the format setting.
 */
function ReplyBody({
    fireflyCards,
    onSendFollowup,
    ...props
}: MarkdownProps & { fireflyCards: boolean; onSendFollowup?: (text: string) => void }) {
    return isOpenUiReply(props.children, props.streaming) ? (
        <OpenUiReply {...props} fireflyCards={fireflyCards} onSendFollowup={onSendFollowup} />
    ) : (
        <Markdown {...props} />
    );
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
    feedback,
    onFeedback,
    onFeedbackComment,
    onSendFollowup,
    onBindCredential,
    followupSuggestions = [],
    LinkComponent,
    renderClientTool,
    renderPreviewButton,
    renderPreviewTrailing,
    renderPreviewCard,
    renderFileCards,
    hideActivityChrome = false,
    replyActivity = 'detailed',
    yieldToolWindow = false,
    fireflyCards = true,
    time,
    onViewSources,
    failure = null,
}: AssistantMessageProps) {
    const { t } = useLingui();
    const isStreaming = message.metadata?.status === 'streaming';
    // Shared views show the answer only — strip reasoning and tool calls before
    // the timeline so Think / Worked / Defillama-style rows never form.
    // Minimal keeps the cards that wait on the user (questions, approvals) and drops the rest.
    const displayMessage = useMemo((): ChatMessage => {
        if (!hideActivityChrome && replyActivity !== 'minimal') return message;
        const parts = hideActivityChrome
            ? message.parts.filter((part) => part.type !== 'reasoning' && part.type !== 'dynamic-tool')
            : message.parts.filter(isMinimalVisiblePart);
        return parts.length === message.parts.length ? message : { ...message, parts };
    }, [hideActivityChrome, replyActivity, message]);
    // Minimal hides the tool calls, not what they produced: previews, saved files and charts still show.
    const cardParts = hideActivityChrome ? displayMessage.parts : message.parts;
    const citationTurns = useMemo(() => citationTurnsFromParts(displayMessage.parts), [displayMessage.parts]);
    const copyText = stripOpenUiBlocks(
        stripFireflyUiComments(
            rewriteSearchCitations(
                displayMessage.parts
                    .filter((part) => part.type === 'text')
                    .map((part) => part.text)
                    .join('\n\n'),
                citationTurns,
            ).text,
        ),
    );
    // Raw parts, not displayMessage: shared views drop the search calls that resolve citations.
    const sources = useMemo(
        () => (isStreaming || !onViewSources ? [] : collectMessageSources(message.parts)),
        [isStreaming, onViewSources, message.parts],
    );
    const handleViewSources = useCallback(() => onViewSources?.(sources), [onViewSources, sources]);
    const hasQuestion = displayMessage.parts.some((part) => part.type === 'dynamic-tool' && isQuestionInputPart(part));
    const timeline = useMemo(() => buildTurnTimeline(displayMessage, { events }), [displayMessage, events]);
    const minimalWindow = useMemo(
        () => (!hideActivityChrome && replyActivity === 'minimal' ? minimalWindowPart(message) : undefined),
        [hideActivityChrome, replyActivity, message],
    );
    const fileThread = thread ?? [displayMessage];
    const sandboxPreviewInline =
        partsHaveClientTool(cardParts, '@firefly/sandbox-preview') ||
        cardParts.some(
            (part) => part.type === 'text' && !!part.text && openUiCallsComponent(part.text, 'SandboxPreview'),
        );
    const sandboxPreviewCard = sandboxPreviewInline || !fireflyCards ? undefined : renderPreviewCard?.(cardParts);
    const fileCards = fireflyCards ? renderFileCards?.(cardParts) : undefined;
    const marketCharts = useMemo(() => (fireflyCards ? collectMarketCharts(cardParts) : []), [fireflyCards, cardParts]);
    const previewCard =
        (sandboxPreviewCard !== null && sandboxPreviewCard !== undefined) ||
        (fileCards !== null && fileCards !== undefined) ||
        marketCharts.length > 0 ? (
            <>
                {marketCharts.map((chart) => (
                    <MarketChartCard key={chart.chart} chart={chart} />
                ))}
                {sandboxPreviewCard}
                {fileCards}
            </>
        ) : undefined;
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
                        <ReplyBody
                            streaming={part.state === 'streaming'}
                            LinkComponent={LinkComponent}
                            citationTurns={citationTurns}
                            renderClientTool={renderClientTool}
                            fireflyCards={fireflyCards}
                            onSendFollowup={failure ? undefined : onSendFollowup}
                            fireflyLinks
                        >
                            {part.text}
                        </ReplyBody>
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

    const renderNode = (node: TimelineNode, nodeIndex: number): ReactNode => {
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
                if (hideActivityChrome) return null;
                return renderGrouped(node.group, `group:${nodeIndex}`, {
                    defaultExpanded: node.group.kind === 'think' ? isStreaming : undefined,
                    trailing: renderPreviewTrailing?.(node.group.parts.map(({ part }) => part)),
                });
            case 'worked':
                if (hideActivityChrome) return null;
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
    };

    // Compact: a still-open run shows only its newest call until it folds into Worked.
    const renderTimeline = (): ReactNode[] => {
        const rendered: ReactNode[] = [];
        let liveNodes: Array<[TimelineNode, number]> = [];
        const flushLive = () => {
            if (liveNodes.length === 0) return;
            const parts = liveNodes.flatMap(([node]) =>
                node.type === 'group' ? node.group.parts : node.type === 'standalone' ? [node] : [],
            );
            const featured = featuredToolPart(parts);
            if (featured && !hideActivityChrome) {
                // The host's thinking indicator stands in for a run waiting on its next step.
                if (!yieldToolWindow) {
                    rendered.push(
                        <ToolFeedbackWindow
                            key={`tool-window:${liveNodes[0]![1]}`}
                            part={featured.part}
                            interactive={interactive}
                            isStreaming={isStreaming}
                            previousFileContent={priorFileContent(featured.part, featured.index)}
                            onRespond={onRespond}
                        />,
                    );
                }
            } else {
                for (const [node, nodeIndex] of liveNodes) rendered.push(renderNode(node, nodeIndex));
            }
            liveNodes = [];
        };
        let minimalWindowPlaced = !minimalWindow;
        const placeMinimalWindow = () => {
            if (minimalWindowPlaced || !minimalWindow) return;
            minimalWindowPlaced = true;
            rendered.push(
                <ToolFeedbackWindow
                    key={`minimal-window:${minimalWindow.index}`}
                    part={minimalWindow.part}
                    interactive={interactive}
                    isStreaming={isStreaming}
                    previousFileContent={priorFileContent(minimalWindow.part, minimalWindow.index)}
                    onRespond={onRespond}
                />,
            );
        };
        for (const [nodeIndex, node] of timeline.entries()) {
            // Minimal: the window sits where its run is, between the parts around it.
            if (minimalWindow && node.type === 'standalone' && node.index > minimalWindow.index) placeMinimalWindow();
            if (replyActivity === 'compact' && node.type !== 'worked' && node.live) {
                liveNodes.push([node, nodeIndex]);
                continue;
            }
            flushLive();
            rendered.push(renderNode(node, nodeIndex));
        }

        flushLive();
        placeMinimalWindow();
        return rendered;
    };

    return (
        <div className="text-main flex w-full min-w-0 flex-col text-base leading-7">
            <div className="flex flex-col gap-4">
                {renderTimeline()}
                {!previewCardPlaced ? previewCard : null}
                {failure ? <TurnFailureNotice failure={failure} /> : null}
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
                    likeLabel={onFeedback ? t`Good response` : undefined}
                    dislikeLabel={onFeedback ? t`Bad response` : undefined}
                    dislikeReasons={
                        onFeedbackComment
                            ? [
                                  t`Not factually correct`,
                                  t`Didn't follow instructions`,
                                  t`Refused when it shouldn't have`,
                                  t`Being lazy`,
                                  t`Don't like the style`,
                              ]
                            : undefined
                    }
                    dislikeCommentPlaceholder={onFeedbackComment ? t`Tell us more` : undefined}
                    onShare={hasQuestion ? undefined : onShare}
                    onReload={onReload}
                    feedback={feedback}
                    onFeedback={onFeedback}
                    onFeedbackComment={onFeedbackComment}
                    moreLabel={t`More`}
                    timeLabel={time?.label}
                    timeDateTime={time?.dateTime}
                    viewSourcesLabel={t`View sources`}
                    onViewSources={onViewSources && sources.length > 0 ? handleViewSources : undefined}
                    className="-ml-1.5 mt-4"
                />
            ) : null}
            {!isStreaming && !failure && onSendFollowup ? (
                <FollowupSuggestions suggestions={followupSuggestions} onSelect={onSendFollowup} className="mt-3" />
            ) : null}
        </div>
    );
}, assistantMessagePropsAreEqual);
