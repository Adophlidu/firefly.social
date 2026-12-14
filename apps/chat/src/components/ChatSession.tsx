'use client';

import { EMPTY_LIST, IS_PRODUCTION } from '@dimensiondev/constants';
import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { SendIcon } from '@dimensiondev/icons/SendIcon';
import type { ChatCommand } from '@dimensiondev/ui/ChatCommandMenu';
import { ChatReadOnlyTip } from '@dimensiondev/ui/ChatReadOnlyTip';
import { RenderClientToolContext } from '@dimensiondev/ui/ClientToolCard';
import { rememberInputResponse } from '@dimensiondev/ui/inputResponseStore';
import {
    type ClientToolInvocation,
    composeUserMessageText,
    toUserClientToolInvocation,
} from '@dimensiondev/ui/userClientTools';
import { readChatPreferences } from '@dimensiondev/utils/chatPreferences';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { ClientError } from 'eve/client';
import { useRouter } from 'next/navigation.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ChatComposer } from '#/components/ChatComposer.js';
import { ChatConfirmModal } from '#/components/ChatConfirmModal.js';
import { ChatHeader } from '#/components/ChatHeader.js';
import { ChatHistoryPanel } from '#/components/ChatHistoryPanel.js';
import { ChatQuotaNotice } from '#/components/ChatQuotaNotice.js';
import { ChatSessionEndedNotice } from '#/components/ChatSessionEndedNotice.js';
import { ChatUsageLine } from '#/components/ChatUsageLine.js';
import { MessageList } from '#/components/MessageList.js';
import { RecentArtifacts } from '#/components/RecentArtifacts.js';
import { renderSocialProfileClientCard } from '#/components/SocialProfileClientCard.js';
import { StarterPromptList } from '#/components/StarterPromptList.js';
import { StarterPrompts } from '#/components/StarterPrompts.js';
import { CHAT_BASE_PATH } from '#/constants.js';
import { useAiUsage } from '#/hooks/useAiUsage.js';
import { type ContinuedThread, useChatAgent } from '#/hooks/useChatAgent.js';
import { useComposerState } from '#/hooks/useComposerState.js';
import { useEffectiveSessionId } from '#/hooks/useEffectiveSessionId.js';
import { useEnqueueSnackbar } from '#/hooks/useEnqueueSnackbar.js';
import { useHistoryCacheSync } from '#/hooks/useHistoryCacheSync.js';
import { useHostMessage } from '#/hooks/useHostMessage.js';
import { useHostPageContext } from '#/hooks/useHostPageContext.js';
import { useMediaViewerSync } from '#/hooks/useMediaViewerSync.js';
import { useRafCoalescedValue } from '#/hooks/useRafCoalescedValue.js';
import { useSandboxFileCapture } from '#/hooks/useSandboxFileCapture.js';
import { useSessionMetadata } from '#/hooks/useSessionMetadata.js';
import { useShareLink } from '#/hooks/useShareLink.js';
import { useSkillCommands } from '#/hooks/useSkillCommands.js';
import { useThreadProjection } from '#/hooks/useThreadProjection.js';
import { useTurnCompletionNotification } from '#/hooks/useTurnCompletionNotification.js';
import { type ChatSessionHistory, supersedeTurn } from '#/lib/api.js';
import {
    parseArtifactAttachmentRef,
    takePendingArtifactAttachment,
    toArtifactAttachmentRef,
} from '#/lib/artifactHandoff.js';
import type { Artifact } from '#/lib/artifacts.js';
import {
    buildAttachmentUserContent,
    type ChatAttachmentDraft,
    hasUnfinishedChatAttachment,
} from '#/lib/chatAttachments.js';
import { getComposerDraftKey, writeComposerTextDraft } from '#/lib/composerDraft.js';
import { linkCachedHistory } from '#/lib/historyCache.js';
import {
    isEmbedded,
    isHostComposeMessage,
    isHostFocusComposerMessage,
    isHostResetChatMessage,
    requestHostCloseMediaViewer,
    requestHostComposeApplied,
    requestHostComposeReady,
    requestHostLogin,
    requestHostNewChat,
    requestHostOpenArtifactPicker,
    requestHostOpenArtifacts,
    requestHostOpenCredentials,
    requestHostOpenFilePreview,
    requestHostOpenHistory,
    requestHostOpenSettings,
    requestHostPagePromptSelected,
    requestHostSessionAction,
    requestHostSessionsChanged,
    requestHostStreamingStatus,
} from '#/lib/iframeBridge.js';
import { blankChatPath, isCommandHiddenInIncognito } from '#/lib/incognito.js';
import { getInputHistory } from '#/lib/inputHistory.js';
import { getStoredModelId, setStoredModelId } from '#/lib/modelPreference.js';
import { type ChatModelId, DEFAULT_CHAT_MODEL_ID, resolveChatModelIdForTier } from '#/lib/models.js';
import { isAlreadyBlankChat } from '#/lib/newChat.js';
import { answerFromComposer } from '#/lib/pendingQuestion.js';
import { QuotaBlock } from '#/lib/quotaBlock.js';
import { getRegenerateTurn, REGENERATE_CLIENT_CONTEXT } from '#/lib/regenerate.js';
import { isTelegramSession } from '#/lib/sessionChannel.js';
import { isSessionEndedError } from '#/lib/sessionEnded.js';
import { hasFinishedShareableTurn } from '#/lib/shareableTurns.js';
import { createStreamingTransitionReporter } from '#/lib/streamingTransitions.js';
import { moveThreadFlags } from '#/lib/threadContinuation.js';
import { findTrailingTurnFailure, turnFailureError } from '#/lib/turnFailure.js';
import { shouldNotifyOnTurnEnd } from '#/lib/turnSummary.js';

interface ChatSessionProps {
    sessionId: string | null;
    initialData: ChatSessionHistory | null;
    /** The threads `initialData` continues, oldest first; shown above it as one conversation. */
    earlierData: readonly ChatSessionHistory[];
    /** A fresh `/history` that extends a cached `initialData`; its metadata is applied in place. */
    latestData: ChatSessionHistory | null;
    /**
     * `initialData` came from the cache and `/history` has not confirmed it.
     * It may predate a running turn, and a send now would land before that
     * turn or be lost to a remount, so sends wait until this clears.
     */
    isHistoryUnconfirmed: boolean;
    /** The host's `?embedded=1` hint, so SSR already renders the embedded-only chrome. */
    initialEmbedded: boolean;
    /**
     * The host's mini window (`?mini=1`): only the thread, the composer and its
     * notices. The host's own title bar replaces `ChatHeader`, and everything
     * that needs room or the artifact library (history, incognito, share,
     * recent artifacts) stays out.
     */
    mini: boolean;
    /**
     * A private session: the backend keeps it out of lists and memory, and this
     * mount keeps it out of the URL and every browser store.
     */
    isIncognito: boolean;
    onEnterIncognito: () => void;
    onExitIncognito: () => void;
    /** The host has lifted this frame over its app shell. */
    isFullscreen: boolean;
    /** Remount this blank chat when Next still thinks we are on `/`. */
    onResetBlankChat: () => void;
    /**
     * This mount is now showing another thread id: a blank chat got its own, or an ended thread went on in a
     * new session. Called before the URL mirrors it.
     */
    onSessionAssigned: (sessionId: string) => void;
    /** `latestData` has turns this mount never resumed into; remount from it. */
    onOutdated: () => void;
    /** Merged onto the root column, e.g. ChatPage's thread crossfade. */
    className?: string;
}

/**
 * A reload hydrates the durable event prefix into `useEveAgent`. Only a
 * history that ends inside a turn asks it to `resume` and follow that turn;
 * a settled one mounts `ready` and the next send streams from its cursor.
 */
export function ChatSession({
    sessionId,
    initialData,
    earlierData,
    latestData,
    isHistoryUnconfirmed,
    initialEmbedded,
    mini,
    isIncognito,
    onEnterIncognito,
    onExitIncognito,
    isFullscreen,
    onResetBlankChat,
    onSessionAssigned,
    onOutdated,
    className,
}: ChatSessionProps) {
    const { t, i18n } = useLingui();
    const router = useRouter();
    const enqueueSnackbar = useEnqueueSnackbar();
    const SESSION_COMMANDS: ChatCommand[] = [
        { name: 'new', description: t`Start a new chat` },
        { name: 'compact', description: t`Compact older conversation history` },
        { name: 'clear', description: t`Clear conversation history` },
        { name: 'usage', description: t`Show credit usage` },
    ];
    // Seeded from the host's hint for SSR; the mount effect still checks the real frame.
    const [embedded, setEmbedded] = useState(initialEmbedded);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    // `null` until the blank-chat strip finishes loading. Starter prompts wait so they do not flash in and out.
    const [hasRecentArtifacts, setHasRecentArtifacts] = useState<boolean | null>(null);
    const handleRecentArtifacts = useCallback((hasItems: boolean | null) => {
        setHasRecentArtifacts(hasItems);
    }, []);
    // The last transport failure, kept apart from `agent.error` so a stale
    // one can be cleared by the next send without touching the hook's state.
    const [streamError, setStreamError] = useState<Error | null>(null);
    const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
    const isTelegram = isTelegramSession(initialData?.session);
    const [selectedModelId, setSelectedModelId] = useState<ChatModelId>(() => {
        // Production has no default-model setting, so a thread starts on Flash until switched.
        const preferred = IS_PRODUCTION
            ? DEFAULT_CHAT_MODEL_ID
            : resolveChatModelIdForTier(readChatPreferences().defaultModel);
        return sessionId ? getStoredModelId(sessionId, undefined, preferred) : preferred;
    });
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const outgoingRef = useRef(false);
    const handleNewSessionRef = useRef<() => void>(() => {});

    useEffect(() => {
        setEmbedded(isEmbedded());
    }, []);

    // Focus the composer on mount (page open / refresh / session switch). The
    // host also pings `focus-composer` after its history drawer finishes
    // closing — Headless UI's trap would otherwise steal this first attempt.
    useEffect(() => {
        textareaRef.current?.focus();
    }, []);
    useHostMessage(isHostFocusComposerMessage, () => {
        textareaRef.current?.focus();
    });

    // The host history drawer's New chat cannot see a thread that never
    // received a session id, so it asks this frame to drop that local state.
    useHostMessage(isHostResetChatMessage, () => {
        handleNewSessionRef.current();
    });

    const handleAgentError = useCallback(
        (error: Error) => {
            setStreamError(error);
            if (ClientError.is(error) && error.status === 401) {
                enqueueSnackbar(t`Sign in to continue.`, { variant: 'error' });
                requestHostLogin();
            }
        },
        [enqueueSnackbar, t],
    );

    // The lists drop the old thread for the new one, which the agent lists once its first message is stored.
    const isNewInListsRef = useRef(false);
    const handleContinued = useCallback(({ from, to, created }: ContinuedThread) => {
        void linkCachedHistory(from, to);
        isNewInListsRef.current = true;
        // Best effort: on failure the thread only loses its pin and bookmark.
        if (created) void moveThreadFlags(from, to).catch(() => {});
    }, []);

    const {
        agent,
        messages,
        earlier,
        tag,
        mountedHistory,
        resolveTurn,
        view,
        isAgentSettled,
        mountedStreamIndex,
        isSessionEnded,
        isContinuable,
        isSessionEndedRef,
        noteSessionEnded,
        send,
        respond,
        stop: handleStop,
        followupBaseline,
        isSendBlocked,
        isBusy,
        isSendLocked,
        displayStatus,
        isBusyRef,
        isQuietResumeRef,
        isWaitingOnInputRef,
        pendingQuestionRef,
    } = useChatAgent({
        initialData,
        earlierData,
        latestData,
        isIncognito,
        selectedModelId,
        onOutdated,
        onError: handleAgentError,
        onContinued: handleContinued,
    });
    const effectiveSessionId = useEffectiveSessionId({
        sessionId,
        liveSessionId: agent.session?.sessionId,
        isIncognito,
        selectedModelId,
        mini,
        onSessionAssigned,
    });

    const streamEvents = agent.events;
    const streamingSessionId = isBusy ? effectiveSessionId : null;

    // Share snapshots only finished turns; sessionId alone arrives mid-stream.
    const canShare = useMemo(
        () => Boolean(effectiveSessionId) && hasFinishedShareableTurn(view),
        [effectiveSessionId, view],
    );
    const {
        title,
        isArchived,
        isBookmarked,
        isBookmarkBusy,
        feedbackByTurn,
        feedbackByTurnRef,
        markArchived,
        rename,
        toggleBookmark,
        setFeedback,
        submitFeedbackComment,
    } = useSessionMetadata({
        initialData,
        earlierData,
        latestData,
        sessionId: effectiveSessionId,
        isIncognito,
        isBusy,
        canBookmark: canShare,
        resolveTurn,
    });
    const isReadOnly = isArchived || isTelegram;
    const { shareBusy, shareSession, shareTurn } = useShareLink({
        sessionId: effectiveSessionId,
        canShare,
        resolveTurn,
    });

    const { markSuperseded } = useHistoryCacheSync({
        initialData: mountedHistory,
        latestData: latestData?.session.sessionId === agent.session?.sessionId ? latestData : null,
        isSettled: isAgentSettled,
        tag,
        mountedStreamIndex,
        cursor: agent.session,
        events: agent.events,
        isIncognito,
        isArchived,
        isBookmarked,
        selectedModelId,
        feedbackByTurnRef,
    });

    const lastAssistantMessage = useMemo(
        () => [...messages].reverse().find((message) => message.role === 'assistant'),
        [messages],
    );
    useTurnCompletionNotification({
        isBusy,
        lastAssistantMessage,
        // The host's card would link back to a thread no URL may open.
        sessionId: isIncognito ? null : effectiveSessionId,
        embedded,
        locale: i18n.locale,
    });
    useSandboxFileCapture(isIncognito ? null : effectiveSessionId, messages, isBusy);

    // The full page marks a history row, so it needs the thread's id.
    useEffect(() => {
        if (!embedded || mini || !effectiveSessionId) return;
        requestHostStreamingStatus(effectiveSessionId, isBusy);
        return () => {
            requestHostStreamingStatus(effectiveSessionId, false);
        };
    }, [embedded, effectiveSessionId, isBusy, mini]);

    // The mini window only shows "replying" on its launcher and takes every `false` for a finished
    // turn, so it hears real transitions only; a new chat's first turn has no id yet.
    const [miniStreamingReporter] = useState(() => createStreamingTransitionReporter(requestHostStreamingStatus));
    useEffect(() => {
        if (!embedded || !mini) return;
        miniStreamingReporter.update(effectiveSessionId ?? '', isBusy);
    }, [embedded, effectiveSessionId, isBusy, mini, miniStreamingReporter]);
    useEffect(() => () => miniStreamingReporter.dispose(), [miniStreamingReporter]);

    // Keyed by the failed turn, so the error keeps its identity while the view moves on.
    const trailingFailure = findTrailingTurnFailure(view);
    const failureTurnId = trailingFailure?.turnId;
    const failureCode = trailingFailure?.code;
    const failureMessage = trailingFailure?.message;
    const turnFailure = useMemo(
        () =>
            failureTurnId === undefined || failureCode === undefined || failureMessage === undefined
                ? undefined
                : turnFailureError({ code: failureCode, message: failureMessage }),
        [failureTurnId, failureCode, failureMessage],
    );
    // The next message goes on in a new session, so the old one having ended is nothing to report.
    const displayError = (isContinuable ? undefined : agent.error) ?? streamError ?? turnFailure;
    /** Explains a refused answer or command. Returns whether the session having ended was why. */
    const handleRefused = useCallback(
        (error: unknown) => {
            if (!noteSessionEnded(error)) return false;
            // Otherwise the ended notice explains it.
            if (!isSessionEndedRef.current) {
                enqueueSnackbar(t`Send a message to pick this chat back up.`, { variant: 'info' });
            }
            return true;
        },
        [noteSessionEnded, isSessionEndedRef, enqueueSnackbar, t],
    );
    const { visibleMessages, hideRegenerated, unhideRegenerated, compactThread, clearThread } = useThreadProjection(
        messages,
        handleRefused,
    );
    const visibleMessagesRef = useRef(visibleMessages);
    visibleMessagesRef.current = visibleMessages;
    const liveThread = useMemo(
        () => ({ events: streamEvents, messages: visibleMessages, earlier, tag }),
        [streamEvents, visibleMessages, earlier, tag],
    );
    const displayThread = useRafCoalescedValue(liveThread, isBusy);
    const displayMessages = displayThread.messages;
    const hasMessages = visibleMessages.length > 0;
    const skills = useSkillCommands();
    const inputHistory = useMemo(() => getInputHistory(visibleMessages), [visibleMessages]);
    const lastDisplayMessageId = displayMessages.at(-1)?.id;
    const isLatestReplyLive =
        followupBaseline !== null && lastDisplayMessageId !== undefined && !followupBaseline.has(lastDisplayMessageId);
    const {
        quotaBlock,
        quotaErrorBlock,
        usageCommandNotice,
        usageWarning,
        checkUsageOnSend,
        checkUsageOnTurnComplete,
        dismissUsageWarning,
        showUsageSummary,
        dismissQuotaError,
    } = useAiUsage({ hasMessages, displayError });
    // A turn settling refetches the quota for the usage reminders. Arms only on an idle→busy
    // transition seen in this mount, so a page load or a resumed turn settling never counts.
    const previousBusyRef = useRef(isBusy);
    const turnArmedRef = useRef(false);
    useEffect(() => {
        const previousBusy = previousBusyRef.current;
        previousBusyRef.current = isBusy;
        if (!previousBusy && isBusy) turnArmedRef.current = true;
        if (!shouldNotifyOnTurnEnd(turnArmedRef.current, previousBusy, isBusy)) return;
        turnArmedRef.current = false;
        if (isNewInListsRef.current) {
            isNewInListsRef.current = false;
            requestHostSessionsChanged();
        }
        if (!isReadOnly) checkUsageOnTurnComplete();
    }, [isBusy, isReadOnly, checkUsageOnTurnComplete]);
    // Every path that starts a stream checks this, not just the locked composer.
    const quotaBlockRef = useRef(quotaBlock);
    quotaBlockRef.current = quotaBlock;

    useMediaViewerSync(displayMessages, embedded);
    // Blank (empty) chats hide the command button entirely.
    const sessionCommands = hasMessages
        ? SESSION_COMMANDS.filter((command) => !isIncognito || !isCommandHiddenInIncognito(command.name))
        : [];
    // The user's skills load from `/name` in any chat, a blank one included; a built-in command keeps its name.
    const skillCommands = skills.filter(({ name }) => !SESSION_COMMANDS.some((command) => command.name === name));
    const availableCommands = [...sessionCommands, ...skillCommands];
    // Embedded defers to the host's own drawer (rendered outside the iframe
    // so it can truly slide in from the screen edge — see
    // requestHostOpenHistory's doc comment). A standalone (non-embedded) load
    // has no host to ask, so it keeps this app's own ChatHistoryPanel.
    const openHistory = embedded ? requestHostOpenHistory : () => setIsHistoryOpen(true);

    // A blank chat keeps its draft under its own key; a thread that went on in a new session takes it along.
    const draftSessionId = sessionId === null ? null : effectiveSessionId;
    const composer = useComposerState({
        sessionId: draftSessionId,
        draftEnabled: !isReadOnly && !isIncognito,
        isIncognito,
        textareaRef,
    });
    const {
        value,
        setValue,
        quote,
        contextCard,
        setContextCard,
        attachmentsRef,
        attachArtifact,
        askSelection,
        clear: clearComposerDraft,
        restore: restoreComposerDraft,
    } = composer;

    // The ended notice explains a session that cannot go on; the rest (the new session did not open) shows
    // under the thread, where eve's own errors already do.
    const reportSendFailure = useCallback((error: unknown) => {
        if (isSessionEndedError(error)) return;
        setStreamError(error instanceof Error ? error : new Error(String(error)));
    }, []);

    const dispatchSend = useCallback(
        (text: string, files: readonly ChatAttachmentDraft[]) => {
            if (quotaBlockRef.current || isSessionEndedRef.current) return;
            outgoingRef.current = true;
            isBusyRef.current = true;
            setStreamError(null);
            const optimistic = files.length
                ? {
                      text,
                      files: files.map((file) => ({
                          mediaType: file.mediaType,
                          url: file.previewUrl,
                          filename: file.filename,
                          size: file.size,
                      })),
                  }
                : null;
            // Queue, not steer: a send that races the end of a turn waits for
            // it instead of being folded in. A turn waiting on the person is
            // the exception — the hook accepts only steer while a turn is open,
            // and the server answers the question or drops the approval with it.
            void Promise.resolve()
                .then(() =>
                    // The files are in the library by now; the turn carries their content URLs.
                    send(
                        files.length ? buildAttachmentUserContent(text, files) : text,
                        { turnPolicy: isWaitingOnInputRef.current ? 'steer' : 'queue' },
                        optimistic,
                    ),
                )
                .catch((error: unknown) => {
                    outgoingRef.current = false;
                    isBusyRef.current = false;
                    reportSendFailure(error);
                    // Back in the composer, so nothing typed is lost.
                    restoreComposerDraft(text, files);
                });
        },
        [send, restoreComposerDraft, isSessionEndedRef, reportSendFailure],
    );

    // Once the agent reports the turn, regenerate no longer needs this latch.
    useEffect(() => {
        if (isSendBlocked) outgoingRef.current = false;
    }, [isSendBlocked]);

    const isHistoryUnconfirmedRef = useRef(isHistoryUnconfirmed);
    isHistoryUnconfirmedRef.current = isHistoryUnconfirmed;
    // A send held for `/history` goes out once it confirms this mount.
    const [heldSend, setHeldSend] = useState<{ followup: string | null } | null>(null);
    const handleSendRef = useRef<() => void>(() => {});
    const handleSendFollowupRef = useRef<(text: string) => void>(() => {});
    useEffect(() => {
        if (!heldSend || isHistoryUnconfirmed) return;
        setHeldSend(null);
        if (heldSend.followup === null) handleSendRef.current();
        else handleSendFollowupRef.current(heldSend.followup);
    }, [heldSend, isHistoryUnconfirmed]);

    const handleSend = () => {
        // An ended session takes nothing; the draft stays for the person to copy.
        if (isSessionEndedRef.current) return;
        const answer = pendingQuestionRef.current && answerFromComposer(pendingQuestionRef.current, value.trim());
        if (answer && attachmentsRef.current.length === 0) {
            clearComposerDraft();
            handleRespond(answer);
            return;
        }
        // A quote only frames a question; it never goes out on its own.
        if (quote && !value.trim()) return;
        const message = composeUserMessageText(contextCard, value.trim(), quote);
        const files = attachmentsRef.current;
        if (!message.trim() && files.length === 0) return;
        if (hasUnfinishedChatAttachment(files)) return;
        // One turn at a time. The draft stays in the composer until this one ends.
        if (isBusyRef.current) return;
        // Saved now, not after the draft debounce, so a remount restores it.
        if (isHistoryUnconfirmedRef.current) {
            writeComposerTextDraft(getComposerDraftKey(draftSessionId), { text: value, quote, contextCard });
            setHeldSend({ followup: null });
            return;
        }
        clearComposerDraft();
        checkUsageOnSend();
        dispatchSend(message, files);
    };
    handleSendRef.current = handleSend;

    // A card handed over by the host ("Ask Firefly AI" on a detail page): a
    // preset prompt goes out right away, "ask anything" just attaches it.
    const handleHostCompose = useCallback(
        (card: ClientToolInvocation, prompt: string, autoSend: boolean, keepDraft = false) => {
            if (autoSend && prompt && !isBusyRef.current && !quotaBlockRef.current && !isSessionEndedRef.current) {
                // A card restored from the draft belongs to an earlier entity; this turn carries its own.
                // `keepDraft` (a starter prompt) leaves what the user attached or typed where it is.
                if (!keepDraft) setContextCard(null);
                checkUsageOnSend();
                dispatchSend(composeUserMessageText(card, prompt), []);
                return;
            }
            setContextCard(card);
            if (prompt) setValue(prompt);
            textareaRef.current?.focus();
        },
        [dispatchSend, checkUsageOnSend, setContextCard, setValue],
    );

    const handleHostArtifactRef = useRef(attachArtifact);
    handleHostArtifactRef.current = attachArtifact;
    const handleAskRecentArtifact = useCallback((artifact: Artifact) => {
        return handleHostArtifactRef.current(toArtifactAttachmentRef(artifact));
    }, []);

    // Standalone loads get the Artifacts page's handoff in-process instead of over the bridge.
    useEffect(() => {
        if (sessionId !== null || initialData !== null || isIncognito) return;
        const pending = takePendingArtifactAttachment();
        if (pending) void handleHostArtifactRef.current(pending);
    }, [sessionId, initialData, isIncognito]);

    // Only a blank chat takes a handoff; announce readiness once listening.
    const acceptsHostCompose = sessionId === null && initialData === null && !isIncognito;
    const hostComposeConsumedRef = useRef(false);
    useHostMessage(
        isHostComposeMessage,
        (data) => {
            if (hostComposeConsumedRef.current) return;
            const artifact = parseArtifactAttachmentRef(data.artifact);
            if (artifact) {
                hostComposeConsumedRef.current = true;
                void attachArtifact(artifact);
                requestHostComposeApplied();
                return;
            }
            const card = toUserClientToolInvocation(data.tool);
            // An unusable card leaves the blank chat, which the host can show now.
            if (card) {
                hostComposeConsumedRef.current = true;
                handleHostCompose(card, data.prompt?.trim() ?? '', data.autoSend === true);
            }
            requestHostComposeApplied();
        },
        acceptsHostCompose,
    );
    useEffect(() => {
        if (!acceptsHostCompose) return;
        hostComposeConsumedRef.current = false;
        requestHostComposeReady();
    }, [acceptsHostCompose]);

    // Questions about the host page's entity lead the mini window's starter prompts; one goes out with its card
    // like a handoff.
    const pageContext = useHostPageContext(mini && !isIncognito && !hasMessages);
    const handleSelectPagePrompt = useCallback(
        (index: number) => {
            const prompt = pageContext?.prompts[index];
            if (!pageContext || !prompt) return;
            // A second click while the first is going out would only overwrite the composer.
            if (isBusyRef.current) return;
            // Until `/history` confirms a cached thread, a send could land before its running turn: fill instead.
            if (pageContext.card) handleHostCompose(pageContext.card, prompt, !isHistoryUnconfirmedRef.current, true);
            else handleSendFollowupRef.current(prompt);
            requestHostPagePromptSelected(index);
        },
        [handleHostCompose, pageContext],
    );

    // The cards key a request by `requestId`; eve 1.0 calls it the interaction id.
    const handleRespond = useCallback(
        (response: { requestId: string; optionId?: string; text?: string }) => {
            // Answering resumes the turn, which streams.
            if (quotaBlockRef.current || isSessionEndedRef.current) return;
            setStreamError(null);
            const question = pendingQuestionRef.current;
            void respond([
                {
                    interactionId: response.requestId,
                    ...(response.optionId === undefined ? {} : { optionId: response.optionId }),
                    ...(response.text === undefined ? {} : { text: response.text }),
                },
            ]).then(
                // Remembered only once eve took it: a refused answer leaves the card answerable.
                () => rememberInputResponse(response),
                (error: unknown) => {
                    // The question closed with its session; its answer still reads as a message in the next one.
                    if (question?.requestId === response.requestId && noteSessionEnded(error)) {
                        const option = question.options?.find(({ id }) => id === response.optionId);
                        const text = response.text ?? option?.label;
                        if (text) dispatchSend(text, EMPTY_LIST);
                        return;
                    }
                    if (handleRefused(error)) return;
                    setStreamError(error instanceof Error ? error : new Error(String(error)));
                },
            );
        },
        [respond, isSessionEndedRef, pendingQuestionRef, noteSessionEnded, dispatchSend, handleRefused],
    );

    // A quiet resume shows the reply as idle, so a click then waits for it to settle.
    const [reloadQueued, setReloadQueued] = useState(false);
    // Only the latest reply offers this. eve cannot replace a turn, so the user
    // message is resent as a new turn and the old one is hidden here and, once
    // the resend is accepted, retired on the backend.
    const handleReloadMessage = useCallback(() => {
        if (outgoingRef.current || isWaitingOnInputRef.current || quotaBlockRef.current || isSessionEndedRef.current) {
            return;
        }
        if (isHistoryUnconfirmedRef.current) {
            setReloadQueued(true);
            return;
        }
        if (isBusyRef.current) {
            if (isQuietResumeRef.current) setReloadQueued(true);
            return;
        }
        const turn = getRegenerateTurn(visibleMessagesRef.current);
        if (!turn) return;
        const replaced = turn.turnId ? resolveTurn(turn.turnId) : null;
        outgoingRef.current = true;
        isBusyRef.current = true;
        setStreamError(null);
        hideRegenerated(turn.hiddenIds);
        void send(
            turn.message,
            { turnPolicy: 'queue', clientContext: REGENERATE_CLIENT_CONTEXT },
            turn.files.length ? { text: turn.text, files: turn.files } : null,
        ).then(
            () => {
                if (!replaced) return;
                markSuperseded(replaced);
                // Best effort: on failure the old turn only reappears after a reload.
                void supersedeTurn(replaced.sessionId, replaced.turnId).catch(() => {});
            },
            (error: unknown) => {
                outgoingRef.current = false;
                isBusyRef.current = false;
                unhideRegenerated(turn.hiddenIds);
                reportSendFailure(error);
            },
        );
    }, [send, resolveTurn, hideRegenerated, unhideRegenerated, markSuperseded, isSessionEndedRef, reportSendFailure]);

    useEffect(() => {
        if (!reloadQueued || isSendBlocked || isHistoryUnconfirmed) return;
        setReloadQueued(false);
        handleReloadMessage();
    }, [handleReloadMessage, isSendBlocked, isHistoryUnconfirmed, reloadQueued]);

    const handleSendFollowup = useCallback(
        (text: string) => {
            if (isHistoryUnconfirmedRef.current) {
                setHeldSend({ followup: text });
                return;
            }
            if (quotaBlockRef.current) return;
            // A suggestion clicked mid-turn, or in an ended session, stays in the composer.
            if (isBusyRef.current || isSessionEndedRef.current) {
                setValue((current) => (current.trim() ? current : text));
                return;
            }
            checkUsageOnSend();
            dispatchSend(text, []);
        },
        [dispatchSend, checkUsageOnSend, isSessionEndedRef],
    );
    handleSendFollowupRef.current = handleSendFollowup;

    // The host renders the credential manager outside this iframe so its
    // backdrop covers the real viewport (same split as openHistory). Only wired
    // when embedded — a standalone load passes no `onBindCredential`, so the
    // bind card just shows its instruction text.
    const handleBindCredential = useCallback((provider: string, resumeCallback: string | undefined) => {
        requestHostOpenCredentials(provider, resumeCallback);
    }, []);

    const handleSelectModel = (modelId: ChatModelId) => {
        setSelectedModelId(modelId);
        if (effectiveSessionId && !isIncognito) setStoredModelId(effectiveSessionId, modelId);
    };

    const handleNewSession = () => {
        // A truly empty composer stays put — remounting just flashes the page
        // and wipes a draft. A failed first send is not that: the user turn
        // and the stream error stay on screen even though eve never assigned
        // a session id, and both New chat buttons have to clear it.
        if (isAlreadyBlankChat(sessionId, effectiveSessionId, hasMessages || displayError !== undefined)) return;
        requestHostCloseMediaViewer();
        if (isIncognito) {
            // Stays incognito, and the host's URL already says so.
            onResetBlankChat();
            return;
        }
        requestHostNewChat();
        // Mini keeps its query so a reload stays mini; the full page writes the bare base path.
        const blankPath = blankChatPath(CHAT_BASE_PATH, { embedded: false, mini, incognito: false });
        // Already a blank chat (its id at most mirrored into the URL): bump
        // ChatPage's key so this remounts empty.
        if (sessionId === null) {
            window.history.replaceState(null, '', blankPath);
            onResetBlankChat();
            return;
        }
        // Not router.push('/'): the root layout is dynamic, so that waits on a
        // server render. ChatPage follows the pathname and swaps in a blank chat.
        // Mini replaces: a same-origin frame's pushed entry lands in the host tab's
        // history, and the tab's Back button would only step this frame back.
        if (mini) window.history.replaceState(null, '', blankPath);
        else window.history.pushState(null, '', blankPath);
    };
    handleNewSessionRef.current = handleNewSession;

    const liveSessionId = () => agent.session?.sessionId ?? effectiveSessionId;

    const handleCompact = async () => {
        const id = liveSessionId();
        if (id && !isSessionEndedRef.current) await compactThread(id);
    };

    const handleClear = async () => {
        const id = liveSessionId();
        if (id && !isSessionEndedRef.current) await clearThread(id);
    };

    const handleSelectCommand = (name: string) => {
        if (skillCommands.some((command) => command.name === name)) {
            // A skill takes the rest of the message as its request, so it is completed, not run.
            setValue(`/${name} `);
            textareaRef.current?.focus();
            return;
        }
        setValue('');
        if (name === 'usage') showUsageSummary();
        else if (name === 'new') handleNewSession();
        else if (name === 'clear') setIsClearConfirmOpen(true);
        else if (name === 'compact') void handleCompact();
        textareaRef.current?.focus();
    };

    // Standalone loads have no host to route through; `router.push` stays inside this app's basePath.
    const openArtifacts = embedded ? requestHostOpenArtifacts : () => router.push('/artifacts');

    const quotaNotice = quotaBlock ? (
        <ChatQuotaNotice
            // The composer stays locked; the tip takes the row under the input.
            block={quotaBlock}
            onRedeem={embedded ? () => requestHostOpenSettings('redeem') : undefined}
            onRetry={dismissQuotaError}
        />
    ) : null;

    const openRedeem = useCallback(() => requestHostOpenSettings('redeem'), []);

    const composerInput = (
        <ChatComposer
            textareaRef={textareaRef}
            composer={composer}
            hasMessages={hasMessages}
            inputHistory={inputHistory}
            isIncognito={isIncognito}
            disabled={quotaBlock !== null}
            disabledNotice={quotaNotice}
            disabledPlaceholder={
                quotaBlock === QuotaBlock.InsufficientCredits ? t`Out of AI credits` : t`Chat is unavailable`
            }
            isBusy={isBusy}
            // An ended session takes no send; the notice in the thread says why.
            isSendLocked={isSendLocked || isSessionEnded}
            onSend={handleSend}
            onStop={handleStop}
            commands={availableCommands}
            onSelectCommand={handleSelectCommand}
            selectedModelId={selectedModelId}
            onSelectModel={handleSelectModel}
            mini={mini}
        />
    );

    return (
        <RenderClientToolContext.Provider value={renderSocialProfileClientCard}>
            <div
                className={cn(
                    'flex size-full min-h-0 flex-col overflow-hidden',
                    { 'md:border-r md:border-line': !embedded },
                    className,
                )}
            >
                {/* Mini: the host's title bar has New chat, open full chat, minimize and close. */}
                {mini ? null : (
                    <ChatHeader
                        isIncognito={isIncognito}
                        thread={
                            hasMessages
                                ? {
                                      title,
                                      hasSession: effectiveSessionId !== null,
                                      isReadOnly,
                                      isArchived,
                                      isBookmarked,
                                      canShare,
                                      isShareLoading: shareBusy === 'all',
                                      isShareBusy: shareBusy !== null,
                                      isBookmarkBusy,
                                      onRename: rename,
                                      onShare: shareSession,
                                      onToggleBookmark: toggleBookmark,
                                      onArchive: () => requestHostSessionAction('archive', effectiveSessionId),
                                      onDelete: () => requestHostSessionAction('delete', effectiveSessionId),
                                  }
                                : null
                        }
                        embedded={embedded}
                        isFullscreen={isFullscreen}
                        onNewChat={handleNewSession}
                        onOpenHistory={openHistory}
                        onOpenArtifacts={
                            embedded && hasMessages && !isReadOnly ? requestHostOpenArtifactPicker : openArtifacts
                        }
                        onOpenSettings={() => requestHostOpenSettings()}
                        onEnterIncognito={onEnterIncognito}
                        onExitIncognito={onExitIncognito}
                    />
                )}

                {isArchived && hasMessages ? (
                    <div className="flex flex-col items-center gap-1 px-4 pb-2 md:px-6">
                        <p className="max-w-2xl text-center text-caption text-second">
                            <Trans>Firefly AI can make mistakes. Always do your own research.</Trans>
                        </p>
                    </div>
                ) : null}

                {hasMessages ? (
                    <MessageList
                        messages={displayMessages}
                        events={displayThread.events}
                        earlier={displayThread.earlier}
                        tag={displayThread.tag}
                        status={displayStatus}
                        // Quota failures are explained by the notice in the composer's place.
                        error={quotaErrorBlock || isSessionEnded ? undefined : displayError}
                        notice={
                            isSessionEnded && !isReadOnly ? (
                                <ChatSessionEndedNotice onNewChat={handleNewSession} />
                            ) : undefined
                        }
                        onRespond={handleRespond}
                        // The backend refuses both on a private session.
                        onShare={isReadOnly || isIncognito || mini ? undefined : shareTurn}
                        sharingTurnId={shareBusy !== null && shareBusy !== 'all' ? shareBusy : null}
                        shareDisabled={shareBusy !== null}
                        onReload={handleReloadMessage}
                        feedbackByTurn={feedbackByTurn}
                        onFeedback={effectiveSessionId && !isIncognito ? setFeedback : undefined}
                        onFeedbackComment={effectiveSessionId && !isIncognito ? submitFeedbackComment : undefined}
                        sessionId={effectiveSessionId}
                        onSendFollowup={
                            isReadOnly || quotaBlock || isSessionEnded || !isLatestReplyLive
                                ? undefined
                                : handleSendFollowup
                        }
                        onBindCredential={embedded ? handleBindCredential : undefined}
                        onAskSelection={isReadOnly ? undefined : askSelection}
                        onPreviewFile={embedded ? requestHostOpenFilePreview : undefined}
                        // Over quota, regenerate and question/approval answers would start a stream.
                        readOnly={isTelegram || quotaBlock !== null || isSessionEnded}
                        // Match shared snapshots: no tool/reasoning chrome, day labels even for today.
                        hideActivityChrome={isArchived}
                        // Mini would leave for the full chat to show it, closing the window mid-reply.
                        autoOpenPreviews={!mini}
                        showTodayTimeSeparators={isArchived}
                        enableScrollToBottom={!isReadOnly}
                        // Mini has no header above the thread, so the first message keeps a gap from the edge.
                        className={cn('min-h-0 flex-1 px-4 pb-4 md:px-6', { 'pt-3': mini })}
                    />
                ) : null}

                <div
                    className={cn({
                        'relative flex w-full flex-col items-center px-4 pb-2 md:px-6': hasMessages,
                        // Size containment gives the blank frame a definite height so the padding below
                        // can use cqh. Recent artifacts and starter prompts then scroll inside this frame.
                        'flex min-h-0 flex-1 flex-col overflow-y-auto px-4 [container-type:size]': !hasMessages,
                    })}
                >
                    <div
                        className={cn('flex w-full flex-col items-center', {
                            // Pin the input slightly above the frame center. The offset is the title
                            // block (8rem mobile, 9rem desktop), not the panels under the input, so
                            // opening or closing those panels grows downward and the input stays put.
                            'gap-6 pb-24 pt-[max(2rem,calc(50cqh_-_8rem))] md:pt-[max(2rem,calc(50cqh_-_9rem))]':
                                !hasMessages && !mini,
                            // Mini's frame is ~544px tall: a smaller title, and the input sits higher so the
                            // starter prompt list under it fits without scrolling.
                            'gap-4 pb-6 pt-[max(1.5rem,calc(50cqh_-_11rem))]': !hasMessages && mini,
                        })}
                    >
                        {hasMessages ? null : (
                            <h1
                                className={cn(
                                    'text-center font-inter font-bold -tracking-wide text-main',
                                    mini ? 'mb-2 text-2xl' : 'mb-5 text-[32px] md:text-[44px]',
                                    // After the sizes: cn drops a line height that precedes a font size.
                                    'leading-tight',
                                )}
                            >
                                {isIncognito ? <Trans>You're incognito</Trans> : <Trans>Web3, answered.</Trans>}
                            </h1>
                        )}
                        {hasMessages && quotaBlock && !isReadOnly ? null : hasMessages && !isArchived ? (
                            <ChatUsageLine
                                usageCommandNotice={usageCommandNotice}
                                usageWarning={usageWarning}
                                onDismissUsageWarning={dismissUsageWarning}
                                isIncognito={isIncognito}
                                onRedeem={embedded ? openRedeem : undefined}
                            />
                        ) : null}
                        {hasMessages && isReadOnly ? (
                            <ChatReadOnlyTip
                                className="mt-1"
                                icon={
                                    isArchived ? (
                                        <ArchiveIcon width={16} height={16} className="text-second" />
                                    ) : (
                                        <SendIcon width={16} height={16} className="text-second" />
                                    )
                                }
                            >
                                {isArchived ? (
                                    <Trans>This conversation is archived.</Trans>
                                ) : (
                                    <Trans>This conversation is from Telegram. Continue it in Telegram.</Trans>
                                )}
                            </ChatReadOnlyTip>
                        ) : (
                            composerInput
                        )}
                        {hasMessages ? null : isIncognito ? (
                            <p className="max-w-md text-center text-caption text-second">
                                <Trans>Firefly AI can't use your wallet, memory, or history here.</Trans>
                            </p>
                        ) : (
                            <>
                                {/* Mini has no artifact library, so starter prompts show without waiting on it. */}
                                {mini ? null : (
                                    <RecentArtifacts
                                        className="w-full max-w-2xl"
                                        embedded={embedded}
                                        onViewAll={openArtifacts}
                                        onAsk={handleAskRecentArtifact}
                                        onHasItems={handleRecentArtifacts}
                                    />
                                )}
                                {/* Locked by quota: prompts can't be sent; the composer says why. */}
                                {quotaBlock ? null : mini ? (
                                    <StarterPromptList
                                        className="max-w-2xl"
                                        onSelect={handleSendFollowup}
                                        pageContext={pageContext}
                                        onSelectPagePrompt={handleSelectPagePrompt}
                                    />
                                ) : hasRecentArtifacts === false ? (
                                    <StarterPrompts className="max-w-2xl" onSelect={handleSendFollowup} />
                                ) : null}
                            </>
                        )}
                    </div>
                </div>
            </div>

            <ChatConfirmModal
                open={isClearConfirmOpen}
                onClose={() => setIsClearConfirmOpen(false)}
                onConfirm={() => {
                    setIsClearConfirmOpen(false);
                    void handleClear();
                }}
                danger
                title={<Trans>Clear conversation?</Trans>}
                description={
                    <Trans>Earlier messages in this chat will be cleared. The chat stays in your history.</Trans>
                }
                confirmLabel={<Trans>Clear</Trans>}
            />

            {embedded || mini || isIncognito ? null : (
                <ChatHistoryPanel
                    open={isHistoryOpen}
                    onClose={() => setIsHistoryOpen(false)}
                    onExited={() => {
                        textareaRef.current?.focus();
                    }}
                    activeSessionId={effectiveSessionId}
                    streamingSessionId={streamingSessionId}
                    onNewChat={handleNewSession}
                    onArchive={markArchived}
                />
            )}
        </RenderClientToolContext.Provider>
    );
}
