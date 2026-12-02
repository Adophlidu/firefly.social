'use client';

import { useChatPreferences } from '@dimensiondev/hooks/useChatPreferences';
import { AssistantMessage as UiAssistantMessage } from '@dimensiondev/ui/AssistantMessage';
import type { ChatMessage, ChatMessagePart, ChatStreamEvent } from '@dimensiondev/ui/chatToolTypes';
import type { MessageFeedback } from '@dimensiondev/ui/MessageActions';
import { parseSandboxPreviewPayload } from '@dimensiondev/ui/sandboxPreview';
import type { StreamFailure } from '@dimensiondev/ui/turnActivity';
import { chatFireflyCardsShown, type ChatReplyActivity } from '@dimensiondev/utils/chatPreferences';
import { memo, type ReactNode, useCallback, useMemo } from 'react';

import { MarkdownLink } from '#/components/MarkdownLink.js';
import { renderPerpsClientCard } from '#/components/PerpsClientCard.js';
import { renderPostDraftClientCard } from '#/components/PostDraftClientCard.js';
import { SandboxPreviewCard } from '#/components/SandboxPreviewCard.js';
import { SavedArtifactCard } from '#/components/SavedArtifactCard.js';
import { renderSocialProfileClientCard } from '#/components/SocialProfileClientCard.js';
import { useFollowupSuggestions } from '#/hooks/useFollowupSuggestions.js';
import { collectSandboxPreviews, latestSandboxPreview } from '#/lib/sandboxPreview.js';
import { collectSavedArtifacts } from '#/lib/savedArtifacts.js';

interface AssistantMessageProps {
    message: ChatMessage;
    /** Tool and reasoning timing for the activity rows; see `toActivityEvents`. */
    events?: readonly ChatStreamEvent[];
    /** Thread messages, used to diff a write against the previous version of the file. */
    thread?: readonly ChatMessage[];
    /** True when this is the latest message, so unanswered HITL cards can still collect a reply. */
    interactive: boolean;
    onRespond: (response: { requestId: string; optionId?: string; text?: string }) => void;
    /** Shares the turn; bound to this message's turn id inside so the prop stays stable across renders. */
    onShare?: (turnId: string) => void;
    /** True while this turn's share link is being created. */
    shareLoading?: boolean;
    /** Disables share without a spinner (e.g. another share is already in flight). */
    shareDisabled?: boolean;
    /** Reload is only wired on the latest thread message. */
    onReload?: () => void;
    /** This reply's rating. */
    feedback?: MessageFeedback | null;
    /** Rates the reply of a turn; omit to hide the like/dislike buttons. */
    onFeedback?: (turnId: string, feedback: MessageFeedback | null) => void;
    /** Confirmed dislike reason; host PUTs dislike + comment once. Opening the menu alone does not rate. */
    onFeedbackComment?: (turnId: string, comment: string) => void;
    /** eve's session id, for fetching follow-up suggestions. Null before the first reply names it. */
    sessionId?: string | null;
    /** Sends a follow-up chip as the next user message. Only wired on the latest thread message. */
    onSendFollowup?: (text: string) => void;
    /** Opens the credential form from a bind card. */
    onBindCredential?: (name: string, resumeCallback: string | undefined) => void;
    /** Shared snapshots: hide Worked / Think chrome; keep tool result cards. */
    hideActivityChrome?: boolean;
    /** Let a preview card open the host's media viewer by itself while the reply streams. */
    autoOpenPreviews?: boolean;
    /** `minimal` keeps only the reply; MessageList shows the thinking indicator meanwhile. */
    replyActivity?: ChatReplyActivity;
    /** The thinking indicator stands in for the one-line tool window while the next step starts. */
    yieldToolWindow?: boolean;
    /** When the reply finished, for the ⋯ menu. */
    time?: { label: string; dateTime: string };
    /** Opens the sources panel for this message. */
    onViewSources?: (messageId: string) => void;
    /** Why this turn failed; rendered inside the reply above its actions. */
    failure?: StreamFailure | null;
}

function assistantMessagePropsAreEqual(prev: AssistantMessageProps, next: AssistantMessageProps): boolean {
    if (
        prev.message !== next.message ||
        prev.interactive !== next.interactive ||
        prev.sessionId !== next.sessionId ||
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
        prev.hideActivityChrome !== next.hideActivityChrome ||
        prev.autoOpenPreviews !== next.autoOpenPreviews ||
        prev.replyActivity !== next.replyActivity ||
        prev.yieldToolWindow !== next.yieldToolWindow ||
        prev.time?.label !== next.time?.label ||
        prev.time?.dateTime !== next.time?.dateTime ||
        prev.onViewSources !== next.onViewSources ||
        prev.failure !== next.failure
    ) {
        return false;
    }
    if (next.message.metadata?.status === 'streaming') {
        return prev.events === next.events && prev.thread === next.thread;
    }
    return true;
}

/** Wires sandbox preview cards, saved-file cards and follow-up fetching onto the shared assistant turn. */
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
    feedback = null,
    onFeedback,
    onFeedbackComment,
    sessionId = null,
    onSendFollowup,
    onBindCredential,
    hideActivityChrome = false,
    autoOpenPreviews = true,
    replyActivity = 'detailed',
    yieldToolWindow = false,
    time,
    onViewSources,
    failure = null,
}: AssistantMessageProps) {
    const isStreaming = message.metadata?.status === 'streaming';
    const preferences = useChatPreferences();
    const showFollowups = preferences.followupSuggestions;
    // A shared snapshot shows the reply as it was written, whatever the viewer's setting.
    const fireflyCards = hideActivityChrome || chatFireflyCardsShown(preferences);
    const followupSuggestions = useFollowupSuggestions(
        sessionId,
        message.id,
        showFollowups && interactive && !isStreaming && !failure && !!onSendFollowup,
    );

    const turnId = message.metadata?.turnId;
    const handleFeedback = useMemo(
        () => (onFeedback && turnId ? (next: MessageFeedback | null) => onFeedback(turnId, next) : undefined),
        [onFeedback, turnId],
    );
    const handleFeedbackComment = useMemo(
        () => (onFeedbackComment && turnId ? (comment: string) => onFeedbackComment(turnId, comment) : undefined),
        [onFeedbackComment, turnId],
    );

    const handleShare = useMemo(() => (onShare && turnId ? () => onShare(turnId) : undefined), [onShare, turnId]);

    const handleViewSources = useMemo(
        () => (onViewSources ? () => onViewSources(message.id) : undefined),
        [onViewSources, message.id],
    );

    const renderPreviewCard = useCallback(
        (parts: Iterable<ChatMessagePart>): ReactNode => {
            const preview = latestSandboxPreview(parts);
            if (!preview) return undefined;
            return <SandboxPreviewCard preview={preview} streaming={isStreaming} autoOpen={autoOpenPreviews} />;
        },
        [autoOpenPreviews, isStreaming],
    );

    const renderFileCards = useCallback((parts: Iterable<ChatMessagePart>): ReactNode => {
        const saved = collectSavedArtifacts(parts);
        if (saved.length === 0) return undefined;
        return (
            <div className="flex flex-col gap-2">
                {saved.map((artifact) => (
                    <SavedArtifactCard key={artifact.artifactId} artifact={artifact} />
                ))}
            </div>
        );
    }, []);

    const renderClientTool = useCallback(
        (name: string, payload: Record<string, unknown>, options?: { compact?: boolean }) => {
            const profile = renderSocialProfileClientCard(name, payload, options);
            if (profile !== undefined) return profile;
            const perps = renderPerpsClientCard(name, payload, options);
            if (perps !== undefined) return perps;
            const draft = renderPostDraftClientCard(name, payload, options);
            if (draft !== undefined) return draft;
            if (name !== '@firefly/sandbox-preview') return undefined;
            const parsed = parseSandboxPreviewPayload(payload);
            if (!parsed) return null;
            const hydrated = collectSandboxPreviews([{ parts: message.parts }]).find(
                (preview) => preview.url === parsed.url,
            );
            return (
                <SandboxPreviewCard
                    preview={{
                        url: parsed.url,
                        expiresAt: hydrated?.expiresAt ?? null,
                        title: parsed.title,
                        kind: parsed.kind,
                    }}
                    streaming={isStreaming}
                    autoOpen={autoOpenPreviews}
                />
            );
        },
        [autoOpenPreviews, isStreaming, message.parts],
    );

    return (
        <UiAssistantMessage
            message={message}
            events={events}
            thread={thread}
            interactive={interactive}
            onRespond={onRespond}
            onShare={handleShare}
            shareLoading={shareLoading}
            shareDisabled={shareDisabled}
            onReload={onReload}
            feedback={feedback}
            onFeedback={handleFeedback}
            onFeedbackComment={handleFeedbackComment}
            onSendFollowup={onSendFollowup}
            onBindCredential={onBindCredential}
            followupSuggestions={followupSuggestions}
            LinkComponent={MarkdownLink}
            renderClientTool={renderClientTool}
            renderPreviewCard={renderPreviewCard}
            renderFileCards={renderFileCards}
            hideActivityChrome={hideActivityChrome}
            replyActivity={replyActivity}
            yieldToolWindow={yieldToolWindow}
            fireflyCards={fireflyCards}
            time={time}
            onViewSources={handleViewSources}
            failure={failure}
        />
    );
}, assistantMessagePropsAreEqual);
