'use client';

import '@dimensiondev/ui/ThinkingIndicator.css';

import { ArrowUpIcon } from '@dimensiondev/icons/ArrowUpIcon';
import { StopIcon } from '@dimensiondev/icons/StopIcon';
import { AssistantMessage } from '@dimensiondev/ui/AssistantMessage';
import type { ChatMessage, ChatStreamEvent } from '@dimensiondev/ui/chatToolTypes';
import { ThinkingIndicator } from '@dimensiondev/ui/ThinkingIndicator';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import {
    type AgentTurnStatus,
    hasVisibleContent,
    isComposerSendBlocked,
    resolveStreamFailure,
    resolveThinkingPlacement,
} from '@dimensiondev/ui/turnActivity';
import { TurnFailureNotice } from '@dimensiondev/ui/TurnFailureNotice';
import { UserMessage } from '@dimensiondev/ui/UserMessage';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { Fragment, memo, useState } from 'react';

export interface ChatSnapshot {
    readonly id: string;
    readonly label: string;
    readonly caption: string;
    readonly status: AgentTurnStatus;
    readonly error?: Error;
    readonly messages: readonly ChatMessage[];
    readonly events?: readonly ChatStreamEvent[];
    readonly showFollowups?: boolean;
}

const SNAPSHOT_USER_TEXT = "What's ETH doing today?";
export const SNAPSHOT_USER_MESSAGE: ChatMessage = {
    id: 'user-1',
    role: 'user',
    parts: [{ type: 'text', text: SNAPSHOT_USER_TEXT }],
};

const CATALOG_USER_IMAGE =
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"><rect width="100%" height="100%" fill="%23d4d4d8"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%2371717a" font-size="16" font-family="sans-serif">chart.png</text></svg>';

export const SNAPSHOT_USER_IMAGE_MESSAGE: ChatMessage = {
    id: 'user-image-1',
    role: 'user',
    parts: [
        {
            type: 'file',
            mediaType: 'image/svg+xml',
            url: CATALOG_USER_IMAGE,
            filename: 'chart.png',
        },
        { type: 'text', text: 'What does this chart show?' },
    ],
};

const FOLLOWUPS = [
    'Break down the last 24h move',
    'Compare ETH to BTC today',
    'What are traders pricing for September?',
];

function noop() {
    return;
}

const SnapshotComposer = memo(function SnapshotComposer({ busy }: { busy: boolean }) {
    const { t } = useLingui();

    return (
        <div className="w-full">
            <div className="flex w-full flex-col gap-3 rounded-3xl border border-secondaryLine bg-lightBg p-3">
                <textarea
                    readOnly
                    rows={1}
                    className="max-h-[200px] min-h-6 w-full resize-none border-0 bg-transparent p-0 text-base leading-6 text-main outline-none placeholder:text-second"
                    placeholder={t`Ask anything`}
                    value=""
                />
                <div className="flex items-center justify-end">
                    {busy ? (
                        <Tooltip content={t`Stop`} placement="top">
                            <button
                                type="button"
                                aria-label={t`Stop`}
                                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-main text-primaryBottom"
                            >
                                <StopIcon variant="filled" width={18} height={18} />
                            </button>
                        </Tooltip>
                    ) : (
                        <Tooltip content={t`Send`} placement="top">
                            <button
                                type="button"
                                disabled
                                aria-label={t`Send`}
                                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-main text-primaryBottom disabled:opacity-40"
                            >
                                <ArrowUpIcon width={16} height={16} strokeWidth={2} />
                            </button>
                        </Tooltip>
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
    const streamFailure = resolveStreamFailure(snapshot.status, snapshot.error, lastMessage);
    const thinkingPlacement = streamFailure ? null : resolveThinkingPlacement(snapshot.status, snapshot.messages);
    const failureInReply =
        streamFailure !== null && lastMessage?.role === 'assistant' && hasVisibleContent(lastMessage);
    const busy = isComposerSendBlocked(snapshot.status, lastMessage);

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
                            className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', {
                                'border-main bg-lightBg text-main': active,
                                'border-secondaryLine text-second hover:bg-lightBg': !active,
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
                    {snapshot.messages.map((message, index) => {
                        const showThinkingAfter = thinkingPlacement !== null && index === thinkingPlacement.afterIndex;
                        if (message.role === 'user') {
                            return (
                                <Fragment key={message.id}>
                                    <UserMessage message={message} />
                                    {showThinkingAfter ? <ThinkingIndicator /> : null}
                                </Fragment>
                            );
                        }
                        if (!hasVisibleContent(message)) return null;
                        const isLatest = index === snapshot.messages.length - 1;
                        return (
                            <Fragment key={message.id}>
                                <AssistantMessage
                                    message={message}
                                    events={snapshot.events}
                                    thread={snapshot.messages}
                                    interactive={isLatest}
                                    onRespond={noop}
                                    onShare={noop}
                                    onReload={isLatest ? noop : undefined}
                                    onFeedback={noop}
                                    onSendFollowup={isLatest && snapshot.showFollowups ? noop : undefined}
                                    followupSuggestions={snapshot.showFollowups ? FOLLOWUPS : []}
                                    failure={isLatest && failureInReply ? streamFailure : null}
                                />
                                {showThinkingAfter ? <ThinkingIndicator /> : null}
                            </Fragment>
                        );
                    })}
                    {thinkingPlacement?.afterIndex === -1 ? <ThinkingIndicator /> : null}
                    {streamFailure && !failureInReply ? <TurnFailureNotice failure={streamFailure} /> : null}
                </div>
                <div className="mx-auto w-full max-w-2xl px-4 pb-4">
                    <SnapshotComposer busy={busy} />
                </div>
            </div>
        </div>
    );
});
