'use client';

import { AssistantMessage as UiAssistantMessage } from '@dimensiondev/ui/AssistantMessage';
import type { ChatMessage, ChatMessagePart, ChatStreamEvent } from '@dimensiondev/ui/chatToolTypes';
import { toolRowModel } from '@dimensiondev/ui/toolRowModel';
import type { EveMessage, MessageStreamEvent } from 'eve/client';
import { memo, type ReactNode, useCallback } from 'react';

import { MarkdownLink } from '#/components/MarkdownLink.js';
import { SandboxPreviewButton } from '#/components/SandboxPreviewButton.js';
import { useFollowupSuggestions } from '#/hooks/useFollowupSuggestions.js';
import { extractSandboxPreview, latestSandboxPreview } from '#/lib/sandboxPreview.js';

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
    if (next.message.metadata?.status === 'streaming') {
        return prev.events === next.events && prev.thread === next.thread;
    }
    return true;
}

/** Wires sandbox preview buttons and follow-up fetching onto the shared assistant turn. */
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
    const isStreaming = message.metadata?.status === 'streaming';
    const followupSuggestions = useFollowupSuggestions(
        sessionId,
        message.id,
        interactive && !isStreaming && !!onSendFollowup,
    );

    const renderPreviewButton = useCallback(
        (part: ChatMessagePart): ReactNode => {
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
        },
        [isStreaming],
    );

    const renderPreviewTrailing = useCallback(
        (parts: Iterable<ChatMessagePart>): ReactNode => {
            const preview = latestSandboxPreview(parts);
            if (!preview) return undefined;
            return (
                <SandboxPreviewButton
                    preview={preview}
                    title={toolRowModel('sandbox_preview', undefined, undefined, undefined).title}
                    autoOpen={isStreaming}
                />
            );
        },
        [isStreaming],
    );

    return (
        <UiAssistantMessage
            message={message as ChatMessage}
            events={events as readonly ChatStreamEvent[] | undefined}
            thread={thread as readonly ChatMessage[] | undefined}
            interactive={interactive}
            onRespond={onRespond}
            onShare={onShare}
            onReload={onReload}
            onSendFollowup={onSendFollowup}
            followupSuggestions={followupSuggestions}
            LinkComponent={MarkdownLink}
            renderPreviewButton={renderPreviewButton}
            renderPreviewTrailing={renderPreviewTrailing}
        />
    );
}, assistantMessagePropsAreEqual);
