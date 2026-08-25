'use client';

import '@dimensiondev/ui/ThinkingIndicator.css';

import type { ChatMessage, ChatMessagePart, ChatStreamEvent, ChatToolPart } from '@dimensiondev/ui/chatToolTypes';
import { hasVisibleText } from '@dimensiondev/ui/chatToolTypes';
import { FollowupSuggestions } from '@dimensiondev/ui/FollowupSuggestions';
import { Markdown } from '@dimensiondev/ui/Markdown';
import { MessageActions } from '@dimensiondev/ui/MessageActions';
import { ReasoningMarkdown } from '@dimensiondev/ui/ReasoningMarkdown';
import { ThinkingIndicator } from '@dimensiondev/ui/ThinkingIndicator';
import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';
import { ToolFeedbackWindow } from '@dimensiondev/ui/ToolFeedbackWindow';
import { TurnActivityGroupRow, TurnActivityRow } from '@dimensiondev/ui/TurnActivityGroup';
import {
    type ActivityGroup,
    buildTurnTimeline,
    featuredToolPart,
    isToolSubgroup,
    type TimelineNode,
    type WorkedItem,
} from '@dimensiondev/ui/turnTimeline';
import { classNames } from '@dimensiondev/utils/classNames';
import { ArrowUpIcon, StopIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { memo, useMemo, useState } from 'react';

export type HookStatus = 'error' | 'ready' | 'streaming' | 'submitted';

export interface ChatSnapshot {
    readonly id: string;
    readonly label: string;
    readonly caption: string;
    readonly status: HookStatus;
    readonly error?: Error;
    readonly messages: readonly ChatMessage[];
    readonly events?: readonly ChatStreamEvent[];
    readonly showFollowups?: boolean;
}

export const SNAPSHOT_USER_TEXT = "What's ETH doing today?";
export const SNAPSHOT_USER_MESSAGE: ChatMessage = {
    id: 'user-1',
    role: 'user',
    parts: [{ type: 'text', text: SNAPSHOT_USER_TEXT }],
};

const FOLLOWUPS = [
    'Break down the last 24h move',
    'Compare ETH to BTC today',
    'What are traders pricing for September?',
];

function noop() {
    return;
}

function isTurnSettled(message: ChatMessage): boolean {
    const status = message.metadata?.status;
    return status === 'complete' || status === 'failed';
}

function hasVisibleContent(message: ChatMessage | undefined): boolean {
    if (!message) return false;
    return message.parts.some(
        (part) =>
            (part.type === 'text' && hasVisibleText(part.text)) ||
            (part.type === 'reasoning' && hasVisibleText(part.text)) ||
            part.type === 'dynamic-tool' ||
            part.type === 'authorization',
    );
}

function shouldShowThinking(status: HookStatus, lastMessage: ChatMessage | undefined): boolean {
    if (status === 'submitted') return true;
    if (status !== 'streaming') return false;
    if (lastMessage?.role === 'assistant' && (isTurnSettled(lastMessage) || hasVisibleContent(lastMessage))) {
        return false;
    }
    return true;
}

function resolveFailure(
    status: HookStatus,
    error: Error | undefined,
    lastMessage: ChatMessage | undefined,
): 'error' | 'interrupted' | null {
    if (status === 'submitted' || status === 'streaming') return null;
    if (error) return 'error';
    if (lastMessage?.role === 'assistant' && lastMessage.metadata?.status === 'streaming') return 'interrupted';
    return null;
}

function workedCount(items: readonly WorkedItem[]): number {
    let count = 0;
    for (const item of items) {
        count += item.type === 'group' ? item.group.count : 1;
    }

    return count;
}

const CatalogUserMessage = memo(function CatalogUserMessage({ text }: { text: string }) {
    return (
        <div className="flex w-full flex-col items-end gap-1.5">
            <div className="min-w-0 max-w-[min(525px,82%)] whitespace-pre-wrap break-words rounded-[22px] bg-lightBg px-4 py-2.5 text-base leading-6 text-main [overflow-wrap:anywhere]">
                {text}
            </div>
        </div>
    );
});

const CatalogFailureNotice = memo(function CatalogFailureNotice({
    kind,
    detail,
}: {
    kind: 'error' | 'interrupted';
    detail?: string;
}) {
    const interrupted = kind === 'interrupted';
    return (
        <div className="flex flex-col gap-1 py-2" role="alert">
            <div className="flex h-6 items-center gap-1.5">
                <span className="relative flex size-3.5 shrink-0 items-center justify-center text-second" aria-hidden>
                    <XCircleIcon width={16} height={16} className="absolute" />
                </span>
                <span className="text-xs text-second">
                    {interrupted ? 'The reply was interrupted.' : 'Something went wrong.'}
                </span>
            </div>
            {interrupted ? (
                <p className="ml-[21px] text-xs leading-5 text-second">
                    The connection closed before the agent finished.
                </p>
            ) : detail ? (
                <p className="ml-[21px] whitespace-pre-wrap break-words text-xs leading-5 text-second [overflow-wrap:anywhere]">
                    {detail}
                </p>
            ) : null}
        </div>
    );
});

const CatalogAssistantMessage = memo(function CatalogAssistantMessage({
    message,
    events,
    showFollowups,
}: {
    message: ChatMessage;
    events?: readonly ChatStreamEvent[];
    showFollowups: boolean;
}) {
    const isStreaming = message.metadata?.status === 'streaming';
    const copyText = message.parts
        .filter((part) => part.type === 'text')
        .map((part) => part.text)
        .join('\n\n');
    const timeline = useMemo(() => buildTurnTimeline(message, { events }), [message, events]);

    const renderTool = (part: ChatToolPart, summaryOnly = false) => (
        <ToolCallCard
            key={part.toolCallId}
            part={part}
            interactive
            isStreaming={isStreaming}
            showPreviewButton={false}
            summaryOnly={summaryOnly}
            previousFileContent={null}
            onRespond={noop}
        />
    );

    const renderActivityPart = (part: ChatMessagePart, index: number) => {
        if (part.type === 'reasoning') {
            return hasVisibleText(part.text) ? (
                <ReasoningMarkdown key={index} className="mt-1" follow={part.state === 'streaming'}>
                    {part.text}
                </ReasoningMarkdown>
            ) : null;
        }
        if (part.type === 'dynamic-tool') return renderTool(part);
        return null;
    };

    const renderGroupParts = (group: ActivityGroup) =>
        group.parts.map(({ part, index }) => renderActivityPart(part, index));

    const renderGrouped = (group: ActivityGroup, key: string, defaultExpanded?: boolean) => {
        const featured = isToolSubgroup(group) ? featuredToolPart(group.parts) : undefined;
        return (
            <TurnActivityGroupRow key={key} group={group} defaultExpanded={featured ? true : defaultExpanded}>
                {featured ? (
                    <ToolFeedbackWindow
                        part={featured.part}
                        interactive
                        isStreaming={isStreaming}
                        previousFileContent={null}
                        onRespond={noop}
                    />
                ) : (
                    renderGroupParts(group)
                )}
            </TurnActivityGroupRow>
        );
    };

    const renderWorkedItem = (item: WorkedItem, itemIndex: number) => {
        if (item.type === 'part') return renderActivityPart(item.part, item.index);
        return renderGrouped(item.group, `worked-group:${itemIndex}`, item.group.kind === 'think' ? undefined : true);
    };

    const renderStandalone = (part: ChatMessagePart, index: number) => {
        if (part.type === 'text') {
            return part.text ? (
                <Markdown key={index} streaming={part.state === 'streaming'}>
                    {part.text}
                </Markdown>
            ) : null;
        }
        if (part.type === 'dynamic-tool') return renderTool(part);
        if (part.type === 'authorization') {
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
                            Continue
                        </a>
                    ) : null}
                </div>
            );
        }
        return null;
    };

    return (
        <div className="flex w-full min-w-0 flex-col text-base leading-7 text-main">
            <div className="flex flex-col gap-4">
                {timeline.map((node: TimelineNode, nodeIndex) => {
                    switch (node.type) {
                        case 'standalone':
                            return renderStandalone(node.part, node.index);
                        case 'group':
                            return renderGrouped(
                                node.group,
                                `group:${nodeIndex}`,
                                node.group.kind === 'think' ? isStreaming : undefined,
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
                    copyLabel="Copy"
                    copiedLabel="Copied"
                    shareLabel="Share"
                    reloadLabel="Reload"
                    onShare={noop}
                    onReload={noop}
                    className="-ml-1.5 mt-4"
                />
            ) : null}
            {!isStreaming && showFollowups ? (
                <FollowupSuggestions suggestions={FOLLOWUPS} onSelect={noop} className="mt-3" />
            ) : null}
        </div>
    );
});

const CatalogComposer = memo(function CatalogComposer({ busy }: { busy: boolean }) {
    return (
        <div className="w-full">
            <div className="flex w-full flex-col gap-3 rounded-3xl border border-secondaryLine bg-lightBg p-5">
                <textarea
                    readOnly
                    rows={1}
                    className="max-h-[200px] min-h-6 w-full resize-none border-0 bg-transparent p-0 text-base leading-6 text-main outline-none placeholder:text-second"
                    placeholder="Ask anything"
                    value=""
                />
                <div className="flex items-center justify-end">
                    {busy ? (
                        <button
                            type="button"
                            aria-label="Stop"
                            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-main text-primaryBottom"
                        >
                            <StopIcon width={18} height={18} strokeWidth={2} />
                        </button>
                    ) : (
                        <button
                            type="button"
                            disabled
                            aria-label="Send"
                            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-main text-primaryBottom disabled:opacity-40"
                        >
                            <ArrowUpIcon width={16} height={16} strokeWidth={2} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
});

export const ChatStateSnapshotDemo = memo(function ChatStateSnapshotDemo({
    switches,
    defaultId,
    groupLabel,
}: {
    switches: readonly ChatSnapshot[];
    defaultId: string;
    groupLabel: string;
}) {
    const [selectedId, setSelectedId] = useState(defaultId);
    const snapshot = switches.find((item) => item.id === selectedId) ?? switches[0]!;
    const lastMessage = snapshot.messages.at(-1);
    const failure = resolveFailure(snapshot.status, snapshot.error, lastMessage);
    const showThinking = failure === null && shouldShowThinking(snapshot.status, lastMessage);
    const busy = snapshot.status === 'submitted' || snapshot.status === 'streaming';

    return (
        <div className="flex w-full min-w-0 flex-col gap-4">
            <div role="radiogroup" aria-label={groupLabel} className="flex flex-wrap gap-1.5">
                {switches.map((item) => {
                    const active = item.id === snapshot.id;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            className={classNames('rounded-full border px-2.5 py-1 text-xs font-medium', {
                                'border-main bg-lightBg text-main': active,
                                'border-line text-second hover:bg-lightBg': !active,
                            })}
                            onClick={() => setSelectedId(item.id)}
                        >
                            {item.label}
                        </button>
                    );
                })}
            </div>
            <p className="text-xs leading-5 text-second">{snapshot.caption}</p>
            <div className="flex min-h-[32rem] w-full flex-col overflow-hidden rounded-xl border border-secondaryLine bg-primaryBottom">
                <div className="mx-auto flex min-h-0 w-full min-w-0 max-w-2xl flex-1 flex-col gap-4 overflow-y-auto p-4">
                    {snapshot.messages.map((message) => {
                        if (message.role === 'user') {
                            const text = message.parts
                                .filter((part) => part.type === 'text')
                                .map((part) => part.text)
                                .join('\n');
                            return <CatalogUserMessage key={message.id} text={text} />;
                        }
                        if (!hasVisibleContent(message)) return null;
                        return (
                            <CatalogAssistantMessage
                                key={message.id}
                                message={message}
                                events={snapshot.events}
                                showFollowups={snapshot.showFollowups === true}
                            />
                        );
                    })}
                    {showThinking ? <ThinkingIndicator /> : null}
                    {failure ? <CatalogFailureNotice kind={failure} detail={snapshot.error?.message} /> : null}
                </div>
                <div className="mx-auto w-full max-w-2xl px-4 pb-4">
                    <CatalogComposer busy={busy} />
                </div>
            </div>
        </div>
    );
});
