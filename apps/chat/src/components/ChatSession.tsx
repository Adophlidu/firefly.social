'use client';

import { resolveAiQuotaUsage } from '@dimensiondev/ai-quota/helpers';
import { resolveUsageCheck, type UsageCheckTrigger } from '@dimensiondev/ai-quota/usageCheckPolicy';
import { IS_PRODUCTION } from '@dimensiondev/constants';
import { useChatPreferences } from '@dimensiondev/hooks/useChatPreferences';
import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { SendIcon } from '@dimensiondev/icons/SendIcon';
import type { ChatCommand } from '@dimensiondev/ui/ChatCommandMenu';
import { ChatInput } from '@dimensiondev/ui/ChatInput';
import { ChatReadOnlyTip } from '@dimensiondev/ui/ChatReadOnlyTip';
import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { ClientToolCard, RenderClientToolContext } from '@dimensiondev/ui/ClientToolCard';
import { rememberInputResponse } from '@dimensiondev/ui/inputResponseStore';
import type { MessageFeedback } from '@dimensiondev/ui/MessageActions';
import { isComposerSendBlocked } from '@dimensiondev/ui/turnActivity';
import {
    type ClientToolInvocation,
    composeUserMessageText,
    splitUserMessageText,
    toUserClientToolInvocation,
} from '@dimensiondev/ui/userClientTools';
import { readChatPreferences } from '@dimensiondev/utils/chatPreferences';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { ClientError } from 'eve/client';
import { activeTurn } from 'eve/events';
import { useEveAgent } from 'eve/react';
import { useRouter } from 'next/navigation.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ChatConfirmModal } from '#/components/ChatConfirmModal.js';
import { ChatHeader } from '#/components/ChatHeader.js';
import { ChatHistoryPanel } from '#/components/ChatHistoryPanel.js';
import { ChatModelIcon } from '#/components/ChatModelIcon.js';
import { ChatQuotaNotice } from '#/components/ChatQuotaNotice.js';
import { ChatSessionEndedNotice } from '#/components/ChatSessionEndedNotice.js';
import { ChatUsageSummaryText } from '#/components/ChatUsageSummary.js';
import { MessageList } from '#/components/MessageList.js';
import { RecentArtifacts } from '#/components/RecentArtifacts.js';
import { renderSocialProfileClientCard } from '#/components/SocialProfileClientCard.js';
import { StarterPrompts } from '#/components/StarterPrompts.js';
import { CHAT_BASE_PATH, EVE_HOST } from '#/constants.js';
import { useAttachmentUploads } from '#/hooks/useAttachmentUploads.js';
import { useComposerDraft } from '#/hooks/useComposerDraft.js';
import { useEnqueueSnackbar } from '#/hooks/useEnqueueSnackbar.js';
import { useRafCoalescedValue } from '#/hooks/useRafCoalescedValue.js';
import { useSandboxFileCapture } from '#/hooks/useSandboxFileCapture.js';
import { useTurnCompletionNotification } from '#/hooks/useTurnCompletionNotification.js';
import { aiQuotaClient } from '#/lib/aiQuotaClient.js';
import {
    ApiError,
    type ChatSessionHistory,
    clearSession,
    clearTurnFeedback,
    compactSession,
    createShare,
    getSessionHistory,
    setTurnFeedback,
    supersedeTurn,
    updateSession,
} from '#/lib/api.js';
import {
    type ArtifactAttachmentRef,
    parseArtifactAttachmentRef,
    takePendingArtifactAttachment,
    toArtifactAttachmentRef,
} from '#/lib/artifactHandoff.js';
import { type Artifact, artifactContentUrl, deleteArtifact, getArtifactBlob } from '#/lib/artifacts.js';
import { getAuthHeaders } from '#/lib/auth.js';
import {
    buildAttachmentUserContent,
    type ChatAttachmentDraft,
    hasUnfinishedChatAttachment,
    MAX_CHAT_ATTACHMENTS,
    prepareChatAttachment,
} from '#/lib/chatAttachments.js';
import {
    createChatMessageProjector,
    latestConversationIndex,
    setPendingOptimisticUserTurn,
} from '#/lib/chatMessages.js';
import { createClearCommandMessage, isClearCommandMessage, localClearCommandMessageId } from '#/lib/clearCommand.js';
import {
    createCompactCommandMessage,
    isCompactCommandMessage,
    localCompactCommandMessageId,
} from '#/lib/compactCommand.js';
import { getComposerDraftKey, writeComposerTextDraft } from '#/lib/composerDraft.js';
import { writeCachedHistory } from '#/lib/historyCache.js';
import { clearLeftMidTurn, historyNeedsResume, markLeftMidTurn, wasLeftMidTurn } from '#/lib/historyNeedsResume.js';
import { buildHistorySnapshot } from '#/lib/historySnapshot.js';
import {
    isEmbedded,
    isHostAiQuotaInvalidateMessage,
    isHostAiQuotaMessage,
    isHostAttachArtifactMessage,
    isHostComposeMessage,
    isHostFocusComposerMessage,
    isHostResetChatMessage,
    isHostSessionArchivedMessage,
    isHostSessionRenamedMessage,
    requestHostAiQuota,
    requestHostBookmarkSync,
    requestHostCloseMediaViewer,
    requestHostComposeReady,
    requestHostLogin,
    requestHostNewChat,
    requestHostOpenArtifactPicker,
    requestHostOpenArtifacts,
    requestHostOpenCredentials,
    requestHostOpenFilePreview,
    requestHostOpenHistory,
    requestHostOpenSettings,
    requestHostRefreshMediaViewer,
    requestHostSessionAction,
    requestHostSessionsChanged,
    requestHostSessionSync,
    requestHostStreamingStatus,
    requestHostSyncMediaViewerEntries,
} from '#/lib/iframeBridge.js';
import { isCommandHiddenInIncognito, PRIVATE_SESSION_HEADER } from '#/lib/incognito.js';
import { getStoredModelId, setStoredModelId } from '#/lib/modelPreference.js';
import {
    type ChatModelId,
    DEFAULT_CHAT_MODEL_ID,
    getChatModelOption,
    getChatModelOptions,
    parseChatModelId,
    resolveChatModelIdForTier,
} from '#/lib/models.js';
import { isAlreadyBlankChat } from '#/lib/newChat.js';
import { answerFromComposer } from '#/lib/pendingQuestion.js';
import { QuotaBlock, resolveQuotaBlock } from '#/lib/quotaBlock.js';
import { getRegenerateTurn, REGENERATE_CLIENT_CONTEXT } from '#/lib/regenerate.js';
import { collectFileWriteSignature, collectSandboxPreviews } from '#/lib/sandboxPreview.js';
import { isTelegramSession } from '#/lib/sessionChannel.js';
import { isSessionEndedError } from '#/lib/sessionEnded.js';
import {
    canHydrate,
    coveredStreamIndex,
    hasStreamPositions,
    isSettled,
    pendingInteractions,
    toAgentTurnStatus,
} from '#/lib/sessionEvents.js';
import { hasFinishedShareableTurn } from '#/lib/shareableTurns.js';
import { buildPublicShareUrl } from '#/lib/shareUrl.js';
import { findTrailingTurnFailure, turnFailureError } from '#/lib/turnFailure.js';
import { takeUsageWarning } from '#/lib/usageWarning.js';

const FILE_WRITE_REFRESH_DEBOUNCE_MS = 400;
const TITLE_REFRESH_DELAYS_MS = [1500, 5000, 15_000];
// How long a usage warning or `/usage` summary holds the disclaimer line before it swaps back.
const USAGE_LINE_HOLD_MS = 8000;

type UsageCommandNotice =
    | {
          token: number;
          kind: 'summary';
          usage: ReturnType<typeof resolveAiQuotaUsage>;
          totalCredits: string;
          remainingCredits: string;
      }
    | { token: number; kind: 'error' };

interface ChatSessionProps {
    sessionId: string | null;
    initialData: ChatSessionHistory | null;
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
    /** A blank chat got its id from the first stream; called before the URL mirrors it. */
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
    latestData,
    isHistoryUnconfirmed,
    initialEmbedded,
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
    // Host-reported AI usage; standalone loads never get one and are not limited here.
    const [isUsageLimitReached, setIsUsageLimitReached] = useState(false);
    // A used percent to warn about briefly in place of the disclaimer line; `null` shows the disclaimer.
    const [usageWarningPercent, setUsageWarningPercent] = useState<number | null>(null);
    // `/usage` borrows that same line, then the disclaimer (or a still-active warning) returns.
    const [usageCommandNotice, setUsageCommandNotice] = useState<UsageCommandNotice | null>(null);
    const usageCommandRequestRef = useRef(0);
    const hasMessagesRef = useRef(false);
    // Latest host-reported used percent; every check re-reads it before asking the host to refetch.
    const usedPercentRef = useRef<number | null>(null);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    // `null` until the blank-chat strip finishes loading. Starter prompts wait so they do not flash in and out.
    const [hasRecentArtifacts, setHasRecentArtifacts] = useState<boolean | null>(null);
    const handleRecentArtifacts = useCallback((hasItems: boolean | null) => {
        setHasRecentArtifacts(hasItems);
    }, []);
    const [value, setValue] = useState('');
    const [attachments, setAttachments] = useState<ChatAttachmentDraft[]>([]);
    // The entity card attached from a Firefly detail page, sent as a
    // firefly-ui comment ahead of the typed text.
    const [contextCard, setContextCard] = useState<ClientToolInvocation | null>(null);
    // Text selected in an assistant reply ("Ask Firefly AI"), sent as a quote
    // ahead of the typed question.
    const [quote, setQuote] = useState<string | null>(null);
    // The last transport failure, kept apart from `agent.error` so a stale
    // one can be cleared by the next send without touching the hook's state.
    const [streamError, setStreamError] = useState<Error | null>(null);
    // eve refused a send, an answer or the stream because the session can no
    // longer take requests (ended, or left behind by an eve upgrade). The
    // thread stays readable; the person starts a new chat to go on.
    const [sessionEndedSeen, setSessionEndedSeen] = useState(false);
    // A quota failure the person has moved past (retried, or redeemed more credits);
    // the hook keeps `agent.error` until the next turn, so it is hidden instead.
    const [dismissedQuotaError, setDismissedQuotaError] = useState<Error | null>(null);
    const quotaErrorRef = useRef<Error | undefined>(undefined);
    // Mirrors the `sessionId` prop until a brand-new chat's id becomes known
    // (see the effect below); used for the history panel's active-thread
    // highlight so it doesn't wait for the URL-driven prop it deliberately
    // never gets.
    const [effectiveSessionId, setEffectiveSessionId] = useState(sessionId);
    const [isArchived, setIsArchived] = useState(initialData?.session.isArchived ?? false);
    const [title, setTitle] = useState(initialData?.session.title ?? null);
    const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
    const isTelegram = isTelegramSession(initialData?.session);
    const isReadOnly = isArchived || isTelegram;
    // A `/clear` whose `context.settled` has not reached the store yet: hide
    // the turns it dropped and show the command in their place.
    const [localClear, setLocalClear] = useState<{ hiddenIds: ReadonlySet<string>; message: ChatMessage } | null>(null);
    // Turns a regenerate replaced; `/history` already leaves them out on reopen.
    const [regeneratedIds, setRegeneratedIds] = useState<ReadonlySet<string>>(() => new Set());
    // A `/compact` whose `context.settled` has not reached the store yet.
    const [localCompact, setLocalCompact] = useState<{ knownIds: ReadonlySet<string>; message: ChatMessage } | null>(
        null,
    );
    // `'all'` = header share; a turn id = that assistant message's share.
    const [shareBusy, setShareBusy] = useState<'all' | string | null>(null);
    const [isBookmarked, setIsBookmarked] = useState(initialData?.session.isBookmarked ?? false);
    const [feedbackByTurn, setFeedbackByTurn] = useState<Readonly<Record<string, MessageFeedback>>>(
        () => initialData?.feedback ?? {},
    );
    const feedbackByTurnRef = useRef(feedbackByTurn);
    feedbackByTurnRef.current = feedbackByTurn;
    // Fresh metadata replaces what the cache mounted with, except where the person changed it since.
    useEffect(() => {
        if (!latestData || !initialData) return;
        const mounted = initialData.session;
        setIsArchived((current) => (current === mounted.isArchived ? latestData.session.isArchived : current));
        setTitle((current) => (current === mounted.title ? latestData.session.title : current));
        setIsBookmarked((current) =>
            current === (mounted.isBookmarked ?? false) ? (latestData.session.isBookmarked ?? false) : current,
        );
        setFeedbackByTurn((current) => {
            const mountedFeedback = initialData.feedback ?? {};
            const freshFeedback = latestData.feedback ?? {};
            const updated: Record<string, MessageFeedback> = { ...current };
            for (const turnId of new Set([...Object.keys(mountedFeedback), ...Object.keys(freshFeedback)])) {
                if (current[turnId] !== mountedFeedback[turnId]) continue;
                const fresh = freshFeedback[turnId];
                if (fresh) updated[turnId] = fresh;
                else delete updated[turnId];
            }

            return updated;
        });
    }, [initialData, latestData]);
    const [bookmarkBusy, setBookmarkBusy] = useState(false);
    const [selectedModelId, setSelectedModelId] = useState<ChatModelId>(() => {
        if (IS_PRODUCTION) return DEFAULT_CHAT_MODEL_ID;
        const preferred = resolveChatModelIdForTier(readChatPreferences().defaultModel);
        return sessionId ? getStoredModelId(sessionId, undefined, preferred) : preferred;
    });
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const attachmentsRef = useRef(attachments);
    attachmentsRef.current = attachments;
    const createdUrlsRef = useRef(new Set<string>());
    // Stop (or a settled turn) releases a last-row that stayed `streaming`
    // after the client store went idle, so the composer does not stay locked.
    const [releasedStreamingMessageId, setReleasedStreamingMessageId] = useState<string | null>(null);
    const { enterToSend, showModelSelector } = useChatPreferences();
    const outgoingRef = useRef(false);
    const selectedModelIdRef = useRef(selectedModelId);
    selectedModelIdRef.current = selectedModelId;
    const handleNewSessionRef = useRef<() => void>(() => {});

    useEffect(() => {
        setEmbedded(isEmbedded());
    }, []);

    // Set when a check asks to evaluateWarning; the next quota update may show the reminder
    // once messages exist (a blank chat has no disclaimer line yet).
    const pendingEvaluateWarningRef = useRef(false);

    const applyUsageSnapshot = useCallback((limitReached: boolean, usedPercent: number | null | undefined) => {
        setIsUsageLimitReached(limitReached);
        usedPercentRef.current = limitReached ? null : (usedPercent ?? null);
        if (!limitReached && quotaErrorRef.current) setDismissedQuotaError(quotaErrorRef.current);
    }, []);

    // Warn once per newly crossed threshold.
    const warnUsage = useCallback(() => {
        const usedPercent = usedPercentRef.current;
        if (!hasMessagesRef.current || usedPercent === null) return;
        if (takeUsageWarning(usedPercent)) setUsageWarningPercent(usedPercent);
    }, []);

    const runUsageCheck = useCallback(
        (trigger: UsageCheckTrigger) => {
            const actions = resolveUsageCheck(trigger);
            if (actions.evaluateWarning) {
                pendingEvaluateWarningRef.current = true;
                warnUsage();
            }
            const applyFromClient = (force: boolean) => {
                void aiQuotaClient
                    .getQuota({ force })
                    .then((quota) => {
                        if (!actions.applyLimit) return;
                        const usage = resolveAiQuotaUsage(quota);
                        applyUsageSnapshot(usage.limitReached, usage.usedPercent);
                        if (actions.evaluateWarning || pendingEvaluateWarningRef.current) {
                            pendingEvaluateWarningRef.current = false;
                            warnUsage();
                        }
                    })
                    .catch(() => {
                        // Keep the last known limit; a turn failure still surfaces 402s.
                    });
            };

            if (actions.refresh === 'force') applyFromClient(true);
            else if (actions.refresh === 'throttled') applyFromClient(false);
            else if (actions.applyLimit) {
                const peeked = aiQuotaClient.peekQuota();
                if (peeked) {
                    const usage = resolveAiQuotaUsage(peeked);
                    applyUsageSnapshot(usage.limitReached, usage.usedPercent);
                } else {
                    applyFromClient(false);
                }
                // Embedded: also accept a host snapshot for an instant lock while the fetch lands.
                requestHostAiQuota();
            }
        },
        [applyUsageSnapshot, warnUsage],
    );

    useEffect(() => {
        const listener = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || event.source !== window.parent) return;
            if (isHostAiQuotaInvalidateMessage(event.data)) {
                void aiQuotaClient
                    .getQuota({ force: true })
                    .then((quota) => {
                        const usage = resolveAiQuotaUsage(quota);
                        applyUsageSnapshot(usage.limitReached, usage.usedPercent);
                    })
                    .catch(() => {});
                return;
            }
            if (!isHostAiQuotaMessage(event.data)) return;
            const actions = resolveUsageCheck('quota_push');
            const { limitReached, usedPercent } = event.data;
            if (actions.applyLimit) applyUsageSnapshot(limitReached, usedPercent);
            if (actions.evaluateWarning || pendingEvaluateWarningRef.current) {
                pendingEvaluateWarningRef.current = false;
                warnUsage();
            }
        };
        window.addEventListener('message', listener);
        runUsageCheck('session_open');
        return () => window.removeEventListener('message', listener);
    }, [applyUsageSnapshot, runUsageCheck, warnUsage]);

    useEffect(() => {
        if (usageWarningPercent === null) return;
        const timer = window.setTimeout(() => setUsageWarningPercent(null), USAGE_LINE_HOLD_MS);
        return () => window.clearTimeout(timer);
    }, [usageWarningPercent]);

    const usageCommandToken = usageCommandNotice?.token ?? null;
    useEffect(() => {
        if (usageCommandToken === null) return;
        const timer = window.setTimeout(() => setUsageCommandNotice(null), USAGE_LINE_HOLD_MS);
        return () => window.clearTimeout(timer);
    }, [usageCommandToken]);

    useEffect(
        () => () => {
            for (const url of createdUrlsRef.current) URL.revokeObjectURL(url);
        },
        [],
    );

    // Focus the composer on mount (page open / refresh / session switch). The
    // host also pings `focus-composer` after its history drawer finishes
    // closing — Headless UI's trap would otherwise steal this first attempt.
    useEffect(() => {
        textareaRef.current?.focus();

        const listener = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || event.source !== window.parent) return;
            if (!isHostFocusComposerMessage(event.data)) return;
            textareaRef.current?.focus();
        };
        window.addEventListener('message', listener);
        return () => window.removeEventListener('message', listener);
    }, []);

    // The host history drawer's New chat cannot see a thread that never
    // received a session id, so it asks this frame to drop that local state.
    useEffect(() => {
        const listener = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || event.source !== window.parent) return;
            if (!isHostResetChatMessage(event.data)) return;
            handleNewSessionRef.current();
        };
        window.addEventListener('message', listener);
        return () => window.removeEventListener('message', listener);
    }, []);

    useEffect(() => {
        const listener = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || event.source !== window.parent) return;
            if (!isHostSessionArchivedMessage(event.data)) return;
            if (event.data.sessionId !== effectiveSessionId) return;
            setIsArchived(true);
        };
        window.addEventListener('message', listener);
        return () => window.removeEventListener('message', listener);
    }, [effectiveSessionId]);

    useEffect(() => {
        const listener = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || event.source !== window.parent) return;
            if (!isHostSessionRenamedMessage(event.data)) return;
            if (event.data.sessionId === effectiveSessionId) setTitle(event.data.title);
        };
        window.addEventListener('message', listener);
        return () => window.removeEventListener('message', listener);
    }, [effectiveSessionId]);

    const handleAgentError = useCallback(
        (error: Error) => {
            setStreamError(error);
            if (isSessionEndedError(error)) setSessionEndedSeen(true);
            if (ClientError.is(error) && error.status === 401) {
                enqueueSnackbar(t`Sign in to continue.`, { variant: 'error' });
                requestHostLogin();
            }
        },
        [enqueueSnackbar, t],
    );

    // The model rides on a per-request header, and eve re-resolves a headers
    // function before every request (stream reconnects included), so reading
    // the ref here is what makes a model switched mid-thread apply to the
    // next turn without remounting the hook.
    const requestHeaders = useCallback(
        async () => ({
            ...(await getAuthHeaders()),
            'x-firefly-model': selectedModelIdRef.current,
            ...(isIncognito ? { [PRIVATE_SESSION_HEADER]: '1' } : {}),
        }),
        [isIncognito],
    );

    // Read once, like every eve option: the events to hydrate and whether to resume.
    const [mount] = useState(() => {
        if (initialData === null) return { events: undefined, streamIndex: 0, resume: false };
        // Events eve cannot read (saved by eve < 1.0, or from an agent on a newer eve) are
        // dropped, and the thread replays from the stream instead of failing to mount.
        if (!canHydrate(initialData.events)) return { events: undefined, streamIndex: 0, resume: true };
        return {
            events: initialData.events,
            // What eve resumes from and reports as `session.streamIndex` once hydrated.
            streamIndex: coveredStreamIndex(initialData.events),
            resume: historyNeedsResume(initialData.events) || wasLeftMidTurn(initialData.session.sessionId),
        };
    });
    const shouldResume = mount.resume;
    const agent = useEveAgent({
        baseUrl: EVE_HOST,
        headers: requestHeaders,
        initialEvents: mount.events,
        initialSession: initialData
            ? { sessionId: initialData.session.sessionId, streamIndex: mount.streamIndex }
            : undefined,
        resume: shouldResume,
        onError: handleAgentError,
    });
    const isResuming = agent.status === 'resuming';
    const isAgentSettled = isSettled(agent);
    const isSessionEnded = sessionEndedSeen || isSessionEndedError(agent.error) || isSessionEndedError(streamError);
    const isSessionEndedRef = useRef(isSessionEnded);
    isSessionEndedRef.current = isSessionEnded;

    // Without a resume, turns that landed elsewhere after `initialData` only show
    // up through the fresh `/history`; remount from it while nothing was sent here.
    const mountedStreamIndex = mount.streamIndex;
    useEffect(() => {
        if (shouldResume || !latestData || !isAgentSettled) return;
        if (agent.session?.streamIndex !== mountedStreamIndex) return;
        if (!hasStreamPositions(latestData.events)) return;
        if (coveredStreamIndex(latestData.events) > mountedStreamIndex) onOutdated();
    }, [shouldResume, latestData, isAgentSettled, agent.session?.streamIndex, mountedStreamIndex, onOutdated]);

    // Turns a regenerate retired in this mount, by turn id, so a cached
    // snapshot leaves them out the way `/history` does.
    const supersededTurnIdsRef = useRef<ReadonlySet<string>>(new Set());
    const cacheMetaRef = useRef({ isArchived, isBookmarked, selectedModelId, latestData });
    cacheMetaRef.current = { isArchived, isBookmarked, selectedModelId, latestData };
    const cachedStreamIndexRef = useRef(mountedStreamIndex);
    // Cache each settled turn, so a reopen paints it without waiting on `/history`.
    useEffect(() => {
        const cursor = agent.session;
        if (isIncognito) return;
        if (!isAgentSettled || !cursor || cursor.streamIndex <= cachedStreamIndexRef.current) return;
        cachedStreamIndexRef.current = cursor.streamIndex;
        const meta = cacheMetaRef.current;
        void writeCachedHistory(
            cursor.sessionId,
            buildHistorySnapshot({
                sessionId: cursor.sessionId,
                base: meta.latestData ?? initialData,
                events: agent.events,
                streamIndex: cursor.streamIndex,
                supersededTurnIds: supersededTurnIdsRef.current,
                feedback: feedbackByTurnRef.current,
                isArchived: meta.isArchived,
                isBookmarked: meta.isBookmarked,
                modelId: meta.selectedModelId,
                now: new Date().toISOString(),
            }),
        );
    }, [isIncognito, isAgentSettled, agent.session, agent.events, initialData]);

    // A brand-new chat (sessionId prop null) gets its id from the first stream
    // event, not from the route. Once it's known, mirror it into the URL so a
    // refresh reopens this thread instead of starting over — via the raw
    // History API, not router.push/replace: those would navigate to
    // `[sessionId]/page.tsx` and remount this component (a new key, per
    // ChatPage), abandoning the live `useEveAgent` store mid-conversation for
    // no reason, since we're already looking at the right thread.
    useEffect(() => {
        if (sessionId !== null) return;
        const liveSessionId = agent.session?.sessionId;
        if (!liveSessionId || liveSessionId === effectiveSessionId) return;
        setEffectiveSessionId(liveSessionId);
        // Refreshing clears an incognito chat, so its id never reaches a URL.
        if (isIncognito) return;
        setStoredModelId(liveSessionId, selectedModelId);
        onSessionAssigned(liveSessionId);
        // Built from the basePath, not the current pathname: New chat leaves a
        // mirrored id in the address bar, and appending to it stacks ids.
        window.history.replaceState(null, '', `${CHAT_BASE_PATH}/${liveSessionId}`);
    }, [isIncognito, sessionId, agent.session?.sessionId, effectiveSessionId, selectedModelId, onSessionAssigned]);

    // Same reasoning as the effect above, but for the HOST's own top-level URL:
    // when embedded, that's the address bar the user actually refreshes, and
    // it's a different document than this one — a `history.replaceState` call
    // here never touches it. Fires whenever effectiveSessionId is non-null for
    // any reason (a brand-new chat's id just arrived above, a thread opened
    // directly from a URL, or one picked from the history panel), so the host
    // stays in sync regardless of how this session became the active one.
    useEffect(() => {
        if (!effectiveSessionId || isIncognito) return;
        requestHostSessionSync(effectiveSessionId);
    }, [effectiveSessionId, isIncognito]);

    const send = agent.send;
    const respond = agent.respond;
    const streamEvents = agent.events;
    const view = agent.view;
    // eve's messages in the view model the shared chat components render.
    const [projectMessages] = useState(createChatMessageProjector);
    const messages = useMemo(
        () => projectMessages(agent.messages, streamEvents),
        [projectMessages, agent.messages, streamEvents],
    );
    // A failed send at the tail never started a turn; the composer and Stop follow the reply before it.
    const lastMessage = messages[latestConversationIndex(messages)];
    const agentStatus = toAgentTurnStatus(agent);
    // An approval or a question pauses its turn (`turn.paused`) rather than
    // ending it, so the turn reads as streaming until the person acts. The
    // composer stays usable then: typing is how a question is answered, and a
    // message that matches no option cancels a pending approval and reaches the
    // model instead — the server routes it either way.
    const activeTurnId = activeTurn(view)?.turnId;
    const waitingInputs = pendingInteractions(view);
    const isWaitingOnInput = waitingInputs.length > 0;
    // The one question the turn is holding on, if that is what it holds on.
    // Text typed into the composer then is that question's answer, and has to
    // go out as one: sent as a message, the server consumes it as the answer
    // and never echoes it back, so the optimistic bubble would wait forever.
    const pendingQuestion =
        waitingInputs.length === 1 && waitingInputs[0]?.request.kind === 'question'
            ? {
                  requestId: waitingInputs[0].interactionId,
                  allowFreeform: waitingInputs[0].request.allowFreeform,
                  options: waitingInputs[0].request.options,
              }
            : undefined;
    // eve rejects a send while it resumes, so sends queue until it settles.
    const isSendBlocked =
        !isWaitingOnInput && isComposerSendBlocked(agentStatus, lastMessage, isResuming, releasedStreamingMessageId);
    // Resuming onto a finished tail only checks for newer events; it reads as idle.
    const isQuietResume =
        isResuming &&
        activeTurnId === undefined &&
        !isComposerSendBlocked('ready', lastMessage, false, releasedStreamingMessageId);
    const isBusy = isSendBlocked && !isQuietResume;
    // A quiet resume still rejects a send, without a turn the person can stop.
    const isSendLocked = isSendBlocked && !isBusy;
    const isQuietResumeRef = useRef(isQuietResume);
    isQuietResumeRef.current = isQuietResume;
    const status = isResuming ? (isQuietResume ? 'ready' : 'streaming') : agentStatus;
    const streamingSessionId = isBusy ? effectiveSessionId : null;
    const isBusyRef = useRef(isSendBlocked);
    isBusyRef.current = isSendBlocked;
    const isWaitingOnInputRef = useRef(isWaitingOnInput);
    isWaitingOnInputRef.current = isWaitingOnInput;
    const pendingQuestionRef = useRef(pendingQuestion);
    pendingQuestionRef.current = pendingQuestion;

    // Switching threads mid-turn leaves a cache without that turn; mark it so
    // the reopen resumes and follows the turn instead of mounting settled.
    const liveSessionIdRef = useRef(agent.session?.sessionId);
    liveSessionIdRef.current = agent.session?.sessionId;
    useEffect(
        () => () => {
            const id = liveSessionIdRef.current;
            if (isIncognito) return;
            if (id && (isBusyRef.current || isWaitingOnInputRef.current)) markLeftMidTurn(id);
        },
        [isIncognito],
    );
    useEffect(() => {
        const id = agent.session?.sessionId;
        if (id && isAgentSettled && !isSendBlocked && !isWaitingOnInput) clearLeftMidTurn(id);
    }, [agent.session?.sessionId, isAgentSettled, isSendBlocked, isWaitingOnInput]);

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

    useEffect(() => {
        if (!embedded || !effectiveSessionId) return;
        requestHostStreamingStatus(effectiveSessionId, isBusy);
        return () => {
            requestHostStreamingStatus(effectiveSessionId, false);
        };
    }, [embedded, effectiveSessionId, isBusy]);

    // The stream never carries the title the backend gives a new thread, and the backend
    // writes it some time after the turn, so ask a few times once a turn settles.
    const hasTitle = title !== null;
    useEffect(() => {
        // The backend names no private session.
        if (hasTitle || isBusy || !effectiveSessionId || isIncognito) return;
        let attempt = 0;
        let timer: number | undefined;
        const schedule = () => {
            const delay = TITLE_REFRESH_DELAYS_MS[attempt];
            if (delay === undefined) return;
            attempt += 1;
            timer = window.setTimeout(() => {
                getSessionHistory(effectiveSessionId)
                    .then(({ session }) => {
                        if (session.title) setTitle((current) => current ?? session.title);
                        else schedule();
                    })
                    .catch(() => {});
            }, delay);
        };
        schedule();
        return () => {
            attempt = TITLE_REFRESH_DELAYS_MS.length;
            window.clearTimeout(timer);
        };
    }, [hasTitle, isBusy, effectiveSessionId, isIncognito]);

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
    // Share snapshots only finished turns; sessionId alone arrives mid-stream.
    const canShare = useMemo(
        () => Boolean(effectiveSessionId) && hasFinishedShareableTurn(view),
        [effectiveSessionId, view],
    );
    const displayError = agent.error ?? streamError ?? turnFailure;
    const quotaErrorBlock = resolveQuotaBlock(displayError);
    quotaErrorRef.current = quotaErrorBlock ? displayError : undefined;
    const quotaBlock =
        (quotaErrorBlock && displayError !== dismissedQuotaError ? quotaErrorBlock : null) ??
        (isUsageLimitReached ? QuotaBlock.InsufficientCredits : null);
    // Every path that starts a stream checks this, not just the locked composer.
    const quotaBlockRef = useRef(quotaBlock);
    quotaBlockRef.current = quotaBlock;
    const visibleMessages = useMemo(() => {
        let next = regeneratedIds.size ? messages.filter((message) => !regeneratedIds.has(message.id)) : messages;
        if (localClear) {
            const kept = next.filter((message) => !localClear.hiddenIds.has(message.id));
            // Once the reducer has projected the clear itself, drop the stand-in.
            next = kept.some(isClearCommandMessage) ? kept : [localClear.message, ...kept];
        }
        if (!localCompact) return next;
        // Once this compaction is projected, drop the stand-in. An older
        // `/compact` already in the thread does not count.
        const projected = next.some(
            (message) => isCompactCommandMessage(message) && !localCompact.knownIds.has(message.id),
        );
        return projected ? next : [...next, localCompact.message];
    }, [localClear, localCompact, messages, regeneratedIds]);
    const visibleMessagesRef = useRef(visibleMessages);
    visibleMessagesRef.current = visibleMessages;
    const liveThread = useMemo(
        () => ({ events: streamEvents, messages: visibleMessages }),
        [streamEvents, visibleMessages],
    );
    const displayThread = useRafCoalescedValue(liveThread, isBusy);
    const displayMessages = displayThread.messages;
    const hasMessages = visibleMessages.length > 0;
    hasMessagesRef.current = hasMessages;

    const lastSyncedPreviewUrls = useRef('');
    useEffect(() => {
        if (!embedded) return;
        const entries = collectSandboxPreviews(displayMessages).map((preview) => ({
            url: preview.url,
            title: preview.url,
        }));
        const key = entries.map((entry) => entry.url).join('\n');
        if (key === lastSyncedPreviewUrls.current) return;
        lastSyncedPreviewUrls.current = key;
        requestHostSyncMediaViewerEntries(entries);
    }, [displayMessages, embedded]);

    const lastFileWriteSignature = useRef<string | null>(null);
    const fileWriteRefreshTimer = useRef<number | null>(null);
    useEffect(() => {
        if (!embedded) return;
        if (collectSandboxPreviews(displayMessages).length === 0) return;
        const signature = collectFileWriteSignature(displayMessages);
        if (lastFileWriteSignature.current === null) {
            lastFileWriteSignature.current = signature;
            return;
        }
        if (signature === lastFileWriteSignature.current) return;
        lastFileWriteSignature.current = signature;
        // `displayMessages` keeps churning while the turn streams, so this
        // effect re-runs many times per second. Keep the debounced refresh on
        // a ref instead of an effect-cleanup timer: a plain cleanup would
        // cancel the pending refresh on every incidental re-render and the
        // early-return above stops it from ever being rescheduled, so the
        // media viewer would never reload after a live file write.
        if (fileWriteRefreshTimer.current !== null) window.clearTimeout(fileWriteRefreshTimer.current);
        fileWriteRefreshTimer.current = window.setTimeout(() => {
            fileWriteRefreshTimer.current = null;
            requestHostRefreshMediaViewer();
        }, FILE_WRITE_REFRESH_DEBOUNCE_MS);
    }, [displayMessages, embedded]);
    useEffect(
        () => () => {
            if (fileWriteRefreshTimer.current !== null) window.clearTimeout(fileWriteRefreshTimer.current);
        },
        [],
    );
    // Blank (empty) chats hide the command button entirely.
    const availableCommands = hasMessages
        ? SESSION_COMMANDS.filter((command) => !isIncognito || !isCommandHiddenInIncognito(command.name))
        : [];
    const selectedModelOption = getChatModelOption(selectedModelId);
    const modelMenuOptions = getChatModelOptions().map((option) => ({
        id: option.id,
        label: option.label,
        description: option.description,
        icon: <ChatModelIcon modelId={option.id} className="shrink-0 text-main" />,
    }));
    // Embedded defers to the host's own drawer (rendered outside the iframe
    // so it can truly slide in from the screen edge — see
    // requestHostOpenHistory's doc comment). A standalone (non-embedded) load
    // has no host to ask, so it keeps this app's own ChatHistoryPanel.
    const openHistory = embedded ? requestHostOpenHistory : () => setIsHistoryOpen(true);

    const {
        uploads: attachmentUploads,
        startUpload: startAttachmentUpload,
        cancelUpload: cancelAttachmentUpload,
    } = useAttachmentUploads({
        isPrivate: isIncognito,
        onUploaded: (id, uploaded) => {
            const next = attachmentsRef.current.map((file) => (file.id === id ? { ...file, ...uploaded } : file));
            attachmentsRef.current = next;
            setAttachments(next);
        },
        onFailed: (error) => {
            enqueueSnackbar(
                error instanceof ApiError && error.status === 415
                    ? t`This file type isn't supported. Try an image, PDF, Office file, CSV, Markdown, text or JSON.`
                    : t`Could not upload the attached files. Try again.`,
                { variant: 'error' },
            );
        },
    });
    // Kept apart from `attachments`, which is written to IndexedDB, bytes included, on every change.
    const composerAttachments = useMemo(
        () =>
            attachments.map((file) => {
                const upload = attachmentUploads[file.id];
                return upload ? { ...file, upload } : file;
            }),
        [attachments, attachmentUploads],
    );

    useComposerDraft({
        draftKey: getComposerDraftKey(sessionId),
        enabled: !isReadOnly && !isIncognito,
        textDraft: { text: value, quote, contextCard },
        attachments,
        // Something typed or handed over by the host before the restore wins.
        onRestoreText: (draft) => {
            if (value || quote || contextCard) return;
            setValue(draft.text);
            setQuote(draft.quote);
            setContextCard(draft.contextCard);
        },
        onRestoreAttachments: (files) => {
            if (attachmentsRef.current.length) {
                for (const file of files) URL.revokeObjectURL(file.previewUrl);

                return;
            }

            for (const file of files) createdUrlsRef.current.add(file.previewUrl);

            attachmentsRef.current = files;
            setAttachments(files);

            // Left mid-upload last time.
            for (const file of files) startAttachmentUpload(file);
        },
    });

    const handleAddFiles = useCallback(
        async (incoming: readonly File[]) => {
            for (const file of incoming) {
                if (attachmentsRef.current.length >= MAX_CHAT_ATTACHMENTS) {
                    enqueueSnackbar(t`You can attach up to 10 files.`, { variant: 'info' });
                    break;
                }
                const result = await prepareChatAttachment(file);
                if (!result.ok) {
                    let message = t`Could not attach that file.`;
                    if (result.error.kind === 'empty') message = t`That file is empty.`;
                    else if (result.error.kind === 'too-large') message = t`File is too large. The limit is 25 MB.`;
                    else if (result.error.kind === 'unsupported') {
                        message = t`This file type isn't supported. Try an image, PDF, Office file, CSV, Markdown, text or JSON.`;
                    }
                    enqueueSnackbar(message, { variant: 'error' });
                    continue;
                }
                createdUrlsRef.current.add(result.draft.previewUrl);
                const next = [...attachmentsRef.current, result.draft];
                attachmentsRef.current = next;
                setAttachments(next);
                startAttachmentUpload(result.draft);
            }
        },
        [enqueueSnackbar, startAttachmentUpload, t],
    );

    const handleRemoveAttachment = useCallback(
        (id: string) => {
            const next = attachmentsRef.current.filter((attachment) => attachment.id !== id);
            const removed = attachmentsRef.current.find((attachment) => attachment.id === id);
            if (removed) {
                createdUrlsRef.current.delete(removed.previewUrl);
                URL.revokeObjectURL(removed.previewUrl);
                cancelAttachmentUpload(id);
                // Best effort: a file left behind only shows in the library.
                if (removed.uploadedArtifactId) void deleteArtifact(removed.uploadedArtifactId).catch(() => undefined);
            }
            attachmentsRef.current = next;
            setAttachments(next);
        },
        [cancelAttachmentUpload],
    );

    const handleRetryAttachment = useCallback(
        (id: string) => {
            const file = attachmentsRef.current.find((attachment) => attachment.id === id);
            if (file) startAttachmentUpload(file);
        },
        [startAttachmentUpload],
    );

    const dispatchSend = useCallback(
        (text: string, files: readonly ChatAttachmentDraft[]) => {
            if (quotaBlockRef.current || isSessionEndedRef.current) return;
            outgoingRef.current = true;
            isBusyRef.current = true;
            setStreamError(null);
            setPendingOptimisticUserTurn(
                files.length
                    ? {
                          text,
                          files: files.map((file) => ({
                              mediaType: file.mediaType,
                              url: file.previewUrl,
                              filename: file.filename,
                              size: file.size,
                          })),
                      }
                    : null,
            );
            // Queue, not steer: a send that races the end of a turn waits for
            // it instead of being folded in. A turn waiting on the person is
            // the exception — the hook accepts only steer while a turn is open,
            // and the server answers the question or drops the approval with it.
            void Promise.resolve()
                .then(() =>
                    // The files are in the library by now; the turn carries their content URLs.
                    send(files.length ? buildAttachmentUserContent(text, files) : text, {
                        turnPolicy: isWaitingOnInputRef.current ? 'steer' : 'queue',
                    }),
                )
                .catch((error: unknown) => {
                    outgoingRef.current = false;
                    isBusyRef.current = false;
                    setPendingOptimisticUserTurn(null);
                    if (isSessionEndedError(error)) setSessionEndedSeen(true);
                    // Back in the composer, so nothing typed is lost.
                    const restored = splitUserMessageText(text);
                    setValue(restored.text);
                    setContextCard(restored.invocation);
                    setQuote(restored.quote);
                    attachmentsRef.current = [...files];
                    setAttachments([...files]);
                });
        },
        [send],
    );

    // Once the agent reports the turn, regenerate no longer needs this latch.
    useEffect(() => {
        if (isSendBlocked) outgoingRef.current = false;
    }, [isSendBlocked]);

    const clearComposerDraft = () => {
        setValue('');
        setContextCard(null);
        setQuote(null);
        setAttachments([]);
        attachmentsRef.current = [];
    };

    // First message on a blank chat: warn + soft refresh. Later sends skip the check.
    const checkUsageOnSubmit = useCallback(() => {
        runUsageCheck(hasMessagesRef.current ? 'later_send' : 'new_chat_first_send');
    }, [runUsageCheck]);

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
            writeComposerTextDraft(getComposerDraftKey(sessionId), { text: value, quote, contextCard });
            setHeldSend({ followup: null });
            return;
        }
        clearComposerDraft();
        checkUsageOnSubmit();
        dispatchSend(message, files);
    };
    handleSendRef.current = handleSend;

    // A card handed over by the host ("Ask Firefly AI" on a detail page): a
    // preset prompt goes out right away, "ask anything" just attaches it.
    const handleHostCompose = useCallback(
        (card: ClientToolInvocation, prompt: string, autoSend: boolean) => {
            if (autoSend && prompt && !isBusyRef.current && !quotaBlockRef.current && !isSessionEndedRef.current) {
                // A card restored from the draft belongs to an earlier entity; this turn carries its own.
                setContextCard(null);
                runUsageCheck(hasMessagesRef.current ? 'later_send' : 'new_chat_first_send');
                dispatchSend(composeUserMessageText(card, prompt), []);
                return;
            }
            setContextCard(card);
            if (prompt) setValue(prompt);
            textareaRef.current?.focus();
        },
        [dispatchSend, runUsageCheck],
    );
    const handleHostComposeRef = useRef(handleHostCompose);
    handleHostComposeRef.current = handleHostCompose;

    // A library file handed over from the Artifacts page: attached as-is, never uploaded again.
    const handleHostArtifact = useCallback(
        (ref: ArtifactAttachmentRef) => {
            const artifactUrl = artifactContentUrl(ref.artifactId, ref.version);
            if (attachmentsRef.current.some((attachment) => attachment.artifactUrl === artifactUrl)) {
                return Promise.resolve();
            }
            return getArtifactBlob({ artifactId: ref.artifactId, latestVersion: ref.version })
                .then(async (blob) => {
                    if (attachmentsRef.current.length >= MAX_CHAT_ATTACHMENTS) return;
                    const draft: ChatAttachmentDraft = {
                        id: crypto.randomUUID(),
                        filename: ref.filename,
                        mediaType: ref.mediaType,
                        previewUrl: URL.createObjectURL(new Blob([blob], { type: ref.mediaType })),
                        bytes: new Uint8Array(await blob.arrayBuffer()),
                        size: blob.size,
                        artifactUrl,
                    };
                    createdUrlsRef.current.add(draft.previewUrl);
                    const next = [...attachmentsRef.current, draft];
                    attachmentsRef.current = next;
                    setAttachments(next);
                    textareaRef.current?.focus();
                })
                .catch(() => {
                    enqueueSnackbar(t`Could not attach that file.`, { variant: 'error' });
                });
        },
        [enqueueSnackbar, t],
    );
    const handleHostArtifactRef = useRef(handleHostArtifact);
    handleHostArtifactRef.current = handleHostArtifact;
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
    useEffect(() => {
        if (sessionId !== null || initialData !== null || isIncognito) return;
        let consumed = false;
        const listener = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || event.source !== window.parent) return;
            if (consumed || !isHostComposeMessage(event.data)) return;
            const artifact = parseArtifactAttachmentRef(event.data.artifact);
            if (artifact) {
                consumed = true;
                void handleHostArtifactRef.current(artifact);
                return;
            }
            const card = toUserClientToolInvocation(event.data.tool);
            if (!card) return;
            consumed = true;
            handleHostComposeRef.current(card, event.data.prompt?.trim() ?? '', event.data.autoSend === true);
        };
        window.addEventListener('message', listener);
        requestHostComposeReady();
        return () => window.removeEventListener('message', listener);
    }, [sessionId, initialData, isIncognito]);

    // The host's file picker over this thread: the pick lands in the composer like a file from disk.
    useEffect(() => {
        const listener = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || event.source !== window.parent) return;
            if (!isHostAttachArtifactMessage(event.data)) return;
            const artifact = parseArtifactAttachmentRef(event.data.artifact);
            if (!artifact) return;
            if (attachmentsRef.current.length >= MAX_CHAT_ATTACHMENTS) {
                enqueueSnackbar(t`You can attach up to 10 files.`, { variant: 'error' });
                return;
            }
            void handleHostArtifactRef.current(artifact);
        };
        window.addEventListener('message', listener);
        return () => window.removeEventListener('message', listener);
    }, [enqueueSnackbar, t]);

    // The cards key a request by `requestId`; eve 1.0 calls it the interaction id.
    const handleRespond = useCallback(
        (response: { requestId: string; optionId?: string; text?: string }) => {
            // Answering resumes the turn, which streams.
            if (quotaBlockRef.current || isSessionEndedRef.current) return;
            setStreamError(null);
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
                    setStreamError(error instanceof Error ? error : new Error(String(error)));
                },
            );
        },
        [respond],
    );

    const copyShareLink = useCallback(
        async (session: string, turnIds?: readonly string[]) => {
            const { share } = await createShare(session, turnIds);
            const shareUrl = buildPublicShareUrl(share.shareId);
            try {
                await navigator.clipboard.writeText(shareUrl);
            } catch {
                enqueueSnackbar(t`Could not copy the link.`, { variant: 'error' });
                return;
            }

            enqueueSnackbar(t`Link copied to clipboard.`, {
                variant: 'success',
                href: shareUrl,
            });
        },
        [enqueueSnackbar, t],
    );

    const handleShareMessage = useCallback(
        (turnId: string) => {
            const session = effectiveSessionId;
            if (!session || shareBusy !== null) return;
            setShareBusy(turnId);
            void copyShareLink(session, [turnId])
                .catch(() => {
                    enqueueSnackbar(t`Could not create the share link.`, { variant: 'error' });
                })
                .finally(() => {
                    setShareBusy(null);
                });
        },
        [copyShareLink, effectiveSessionId, enqueueSnackbar, shareBusy, t],
    );

    const handleFeedback = useCallback(
        (turnId: string, next: MessageFeedback | null) => {
            const session = effectiveSessionId;
            if (!session) return;
            const previous = feedbackByTurnRef.current[turnId] ?? null;
            const apply = (value: MessageFeedback | null) =>
                setFeedbackByTurn((current) => {
                    const updated: Record<string, MessageFeedback> = { ...current };
                    if (value) updated[turnId] = value;
                    else delete updated[turnId];
                    return updated;
                });
            apply(next);
            const request = next ? setTurnFeedback(session, turnId, next) : clearTurnFeedback(session, turnId);
            request.catch(() => {
                // Roll back only if no later click has changed this turn since.
                if ((feedbackByTurnRef.current[turnId] ?? null) === next) apply(previous);
                enqueueSnackbar(t`Could not save your feedback.`, { variant: 'error' });
            });
        },
        [effectiveSessionId, enqueueSnackbar, t],
    );

    const handleFeedbackComment = useCallback(
        (turnId: string, comment: string) => {
            const session = effectiveSessionId;
            if (!session) return;
            const trimmed = comment.trim();
            if (!trimmed) return;
            const previous = feedbackByTurnRef.current[turnId] ?? null;
            const apply = (value: MessageFeedback | null) =>
                setFeedbackByTurn((current) => {
                    const updated: Record<string, MessageFeedback> = { ...current };
                    if (value) updated[turnId] = value;
                    else delete updated[turnId];
                    return updated;
                });
            // One PUT after the user confirms a reason — opening the menu alone does not rate.
            apply('dislike');
            void setTurnFeedback(session, turnId, 'dislike', trimmed).catch(() => {
                if ((feedbackByTurnRef.current[turnId] ?? null) === 'dislike') apply(previous);
                enqueueSnackbar(t`Could not save your feedback.`, { variant: 'error' });
            });
        },
        [effectiveSessionId, enqueueSnackbar, t],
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
        const session = effectiveSessionId;
        const turn = getRegenerateTurn(visibleMessagesRef.current);
        if (!turn) return;
        outgoingRef.current = true;
        isBusyRef.current = true;
        setStreamError(null);
        setPendingOptimisticUserTurn(turn.files.length ? { text: turn.text, files: turn.files } : null);
        setRegeneratedIds((previous) => new Set([...previous, ...turn.hiddenIds]));
        void send(turn.message, { turnPolicy: 'queue', clientContext: REGENERATE_CLIENT_CONTEXT }).then(
            () => {
                if (!session || !turn.turnId) return;
                supersededTurnIdsRef.current = new Set([...supersededTurnIdsRef.current, turn.turnId]);
                // Best effort: on failure the old turn only reappears after a reload.
                void supersedeTurn(session, turn.turnId).catch(() => {});
            },
            (error: unknown) => {
                outgoingRef.current = false;
                isBusyRef.current = false;
                setPendingOptimisticUserTurn(null);
                setRegeneratedIds((previous) => new Set([...previous].filter((id) => !turn.hiddenIds.has(id))));
                if (isSessionEndedError(error)) setSessionEndedSeen(true);
            },
        );
    }, [effectiveSessionId, send]);

    useEffect(() => {
        if (!reloadQueued || isSendBlocked || isHistoryUnconfirmed) return;
        setReloadQueued(false);
        handleReloadMessage();
    }, [handleReloadMessage, isSendBlocked, isHistoryUnconfirmed, reloadQueued]);

    const handleAskSelection = useCallback((text: string) => {
        setQuote(text);
        // Focus once the quote has rendered, with the caret after any draft.
        requestAnimationFrame(() => {
            const textarea = textareaRef.current;
            if (!textarea) return;
            textarea.focus();
            textarea.setSelectionRange(textarea.value.length, textarea.value.length);
        });
    }, []);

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
            checkUsageOnSubmit();
            dispatchSend(text, []);
        },
        [dispatchSend, checkUsageOnSubmit],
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

    const handleShare = () => {
        const session = effectiveSessionId;
        if (!session || !canShare || shareBusy !== null) return;
        setShareBusy('all');
        void copyShareLink(session)
            .catch(() => {
                enqueueSnackbar(t`Could not create the share link.`, { variant: 'error' });
            })
            .finally(() => {
                setShareBusy(null);
            });
    };

    const handleBookmark = () => {
        const session = effectiveSessionId;
        if (!session || !canShare || bookmarkBusy) return;
        const next = !isBookmarked;
        setIsBookmarked(next);
        setBookmarkBusy(true);
        void updateSession(session, { isBookmarked: next })
            .then(() => requestHostBookmarkSync(session))
            .catch(() => {
                setIsBookmarked(!next);
                enqueueSnackbar(next ? t`Could not bookmark this chat.` : t`Could not remove the bookmark.`, {
                    variant: 'error',
                });
            })
            .finally(() => setBookmarkBusy(false));
    };

    const handleRename = (nextTitle: string) => {
        const session = effectiveSessionId;
        if (!session) return;
        const previous = title;
        setTitle(nextTitle);
        void updateSession(session, { title: nextTitle })
            .then(() => requestHostSessionsChanged())
            .catch(() => {
                setTitle(previous);
                enqueueSnackbar(t`Could not rename this chat.`, { variant: 'error' });
            });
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
        // Already a blank chat (its id at most mirrored into the URL): bump
        // ChatPage's key so this remounts empty.
        if (sessionId === null) {
            window.history.replaceState(null, '', CHAT_BASE_PATH);
            onResetBlankChat();
            return;
        }
        // Not router.push('/'): the root layout is dynamic, so that waits on a
        // server render. ChatPage follows the pathname and swaps in a blank chat.
        window.history.pushState(null, '', CHAT_BASE_PATH);
    };
    handleNewSessionRef.current = handleNewSession;

    const liveSessionId = () => agent.session?.sessionId ?? effectiveSessionId;

    // A control the session can no longer take explains itself with the ended notice, not a snackbar.
    const reportControlFailure = (error: unknown, fallback: string) => {
        if (isSessionEndedError(error)) {
            setSessionEndedSeen(true);
            return;
        }
        enqueueSnackbar(error instanceof Error ? error.message : fallback, { variant: 'error' });
    };

    const handleCompact = async () => {
        const id = liveSessionId();
        if (!id || isSessionEndedRef.current) return;

        try {
            await compactSession(id);
            setLocalCompact({
                knownIds: new Set(messages.filter(isCompactCommandMessage).map((message) => message.id)),
                message: createCompactCommandMessage(localCompactCommandMessageId()),
            });
        } catch (error) {
            reportControlFailure(error, t`Compact failed.`);
        }
    };

    const handleClear = async () => {
        const id = liveSessionId();
        if (!id || isSessionEndedRef.current) return;

        try {
            await clearSession(id);
            setLocalCompact(null);
            setLocalClear({
                hiddenIds: new Set(messages.map((message) => message.id)),
                message: createClearCommandMessage(localClearCommandMessageId()),
            });
        } catch (error) {
            reportControlFailure(error, t`Clear failed.`);
        }
    };

    const handleStop = () => {
        if (lastMessage?.role === 'assistant' && lastMessage.metadata?.status === 'streaming') {
            setReleasedStreamingMessageId(lastMessage.id);
        }
        // Durable, guarded by the turn the hook is following, and it keeps the
        // local stream attached so the cancelled `turn.settled` can settle the
        // in-flight assistant message. Nothing to do before the first turn has an id.
        if (!agent.session?.sessionId) return;
        void agent.cancel().catch((error: unknown) => {
            reportControlFailure(error, t`Cancel failed.`);
        });
    };

    const handleSelectCommand = (name: string) => {
        setValue('');
        if (name === 'usage') {
            const requestId = usageCommandRequestRef.current + 1;
            usageCommandRequestRef.current = requestId;
            void aiQuotaClient
                .getQuota({ force: true })
                .then((quota) => {
                    if (usageCommandRequestRef.current !== requestId) return;
                    setUsageCommandNotice({
                        token: requestId,
                        kind: 'summary',
                        usage: resolveAiQuotaUsage(quota),
                        totalCredits: quota.totalCredits,
                        remainingCredits: quota.remainingCredits,
                    });
                })
                .catch(() => {
                    if (usageCommandRequestRef.current !== requestId) return;
                    setUsageCommandNotice({ token: requestId, kind: 'error' });
                });
        } else if (name === 'new') handleNewSession();
        else if (name === 'clear') setIsClearConfirmOpen(true);
        else if (name === 'compact') void handleCompact();
        textareaRef.current?.focus();
    };

    // Standalone loads have no host to route through; `router.push` stays inside this app's basePath.
    const openArtifacts = embedded ? requestHostOpenArtifacts : () => router.push('/artifacts');

    const quotaNotice = quotaBlock ? (
        <ChatQuotaNotice
            className="max-w-2xl"
            // The composer stays locked; the tip sits above it in a thread and under it in a blank chat.
            block={quotaBlock}
            onRedeem={embedded ? () => requestHostOpenSettings('redeem') : undefined}
            onRetry={() => {
                if (displayError) setDismissedQuotaError(displayError);
            }}
        />
    ) : null;

    const showUsageCommand = usageCommandNotice !== null && !quotaBlock;
    const showUsageWarning = usageWarningPercent !== null && !quotaBlock && !showUsageCommand;

    const composer = (
        <ChatInput
            className="max-w-2xl"
            textareaRef={textareaRef}
            autoFocus
            filled={hasMessages}
            dashed={isIncognito}
            placeholder={hasMessages && !quote ? t`Ask anything, or type / for commands` : undefined}
            value={value}
            onChange={setValue}
            disabled={quotaBlock !== null}
            attachments={composerAttachments}
            onRemoveAttachment={handleRemoveAttachment}
            onRetryAttachment={handleRetryAttachment}
            onAddFiles={handleAddFiles}
            attachDisabled={attachments.length >= MAX_CHAT_ATTACHMENTS}
            isBusy={isBusy}
            sendDisabled={isSendLocked || isSessionEnded || hasUnfinishedChatAttachment(attachments)}
            onSend={handleSend}
            sendShortcut={enterToSend ? 'enter' : 'mod-enter'}
            onStop={handleStop}
            commands={availableCommands}
            onSelectCommand={handleSelectCommand}
            modelSelector={
                !IS_PRODUCTION && showModelSelector
                    ? {
                          options: modelMenuOptions,
                          selectedId: selectedModelId,
                          selectedLabel: selectedModelOption.label,
                          onSelect: (id) => {
                              const parsed = parseChatModelId(id);
                              if (parsed) handleSelectModel(parsed);
                          },
                      }
                    : undefined
            }
            contextCard={
                contextCard ? (
                    <ClientToolCard name={contextCard.name} payload={contextCard.payload} compact />
                ) : undefined
            }
            onRemoveContextCard={() => setContextCard(null)}
            quote={quote}
            onRemoveQuote={() => setQuote(null)}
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
                                  isBookmarkBusy: bookmarkBusy,
                                  onRename: handleRename,
                                  onShare: handleShare,
                                  onToggleBookmark: handleBookmark,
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
                        status={status}
                        // Quota failures are explained by the notice in the composer's place.
                        error={quotaErrorBlock || isSessionEnded ? undefined : displayError}
                        notice={
                            isSessionEnded && !isReadOnly ? (
                                <ChatSessionEndedNotice onNewChat={handleNewSession} />
                            ) : undefined
                        }
                        onRespond={handleRespond}
                        // The backend refuses both on a private session.
                        onShare={isReadOnly || isIncognito ? undefined : handleShareMessage}
                        sharingTurnId={shareBusy !== null && shareBusy !== 'all' ? shareBusy : null}
                        shareDisabled={shareBusy !== null}
                        onReload={handleReloadMessage}
                        feedbackByTurn={feedbackByTurn}
                        onFeedback={effectiveSessionId && !isIncognito ? handleFeedback : undefined}
                        onFeedbackComment={effectiveSessionId && !isIncognito ? handleFeedbackComment : undefined}
                        sessionId={effectiveSessionId}
                        onSendFollowup={isReadOnly || quotaBlock || isSessionEnded ? undefined : handleSendFollowup}
                        onBindCredential={embedded ? handleBindCredential : undefined}
                        onAskSelection={isReadOnly ? undefined : handleAskSelection}
                        onPreviewFile={embedded ? requestHostOpenFilePreview : undefined}
                        // Over quota, regenerate and question/approval answers would start a stream.
                        readOnly={isTelegram || quotaBlock !== null || isSessionEnded}
                        // Match shared snapshots: no tool/reasoning chrome, day labels even for today.
                        hideActivityChrome={isArchived}
                        showTodayTimeSeparators={isArchived}
                        enableScrollToBottom={!isReadOnly}
                        className="min-h-0 flex-1 px-4 pb-4 md:px-6"
                    />
                ) : null}

                <div
                    className={cn({
                        'relative flex w-full flex-col items-center px-4 pb-4 md:px-6': hasMessages,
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
                                !hasMessages,
                        })}
                    >
                        {hasMessages ? null : (
                            <h1 className="mb-5 text-center font-inter text-[32px] font-bold leading-tight -tracking-wide text-main md:text-[44px]">
                                {isIncognito ? <Trans>You're incognito</Trans> : <Trans>Web3, answered.</Trans>}
                            </h1>
                        )}
                        {hasMessages && quotaNotice && !isReadOnly ? (
                            <div className="mb-2 flex w-full justify-center">{quotaNotice}</div>
                        ) : hasMessages && !isArchived ? (
                            <p
                                className={cn(
                                    'mb-2 max-w-2xl text-center text-caption transition-colors',
                                    showUsageCommand || showUsageWarning ? 'text-warn' : 'text-second',
                                )}
                            >
                                {showUsageCommand && usageCommandNotice ? (
                                    usageCommandNotice.kind === 'error' ? (
                                        <Trans>Failed to load AI usage.</Trans>
                                    ) : (
                                        <ChatUsageSummaryText
                                            usage={usageCommandNotice.usage}
                                            totalCredits={usageCommandNotice.totalCredits}
                                            remainingCredits={usageCommandNotice.remainingCredits}
                                        />
                                    )
                                ) : showUsageWarning ? (
                                    embedded ? (
                                        <Trans>
                                            You've used {usageWarningPercent}% of your usage limit.{' '}
                                            <button
                                                type="button"
                                                className="underline"
                                                onClick={() => requestHostOpenSettings('redeem')}
                                            >
                                                Redeem a code
                                            </button>{' '}
                                            to claim more.
                                        </Trans>
                                    ) : (
                                        <Trans>
                                            You've used {usageWarningPercent}% of your usage limit. Redeem a code to
                                            claim more.
                                        </Trans>
                                    )
                                ) : isIncognito ? (
                                    <Trans>No history, memory, or wallet.</Trans>
                                ) : (
                                    <Trans>Firefly AI can make mistakes. Always do your own research.</Trans>
                                )}
                            </p>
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
                            composer
                        )}
                        {hasMessages ? null : isIncognito ? (
                            (quotaNotice ?? (
                                <p className="max-w-md text-center text-caption text-second">
                                    <Trans>Firefly AI can't use your wallet, memory, or history here.</Trans>
                                </p>
                            ))
                        ) : (
                            <>
                                <RecentArtifacts
                                    className="w-full max-w-2xl"
                                    embedded={embedded}
                                    onViewAll={openArtifacts}
                                    onAsk={handleAskRecentArtifact}
                                    onHasItems={handleRecentArtifacts}
                                />
                                {quotaNotice ??
                                    (hasRecentArtifacts === false ? (
                                        <StarterPrompts className="max-w-2xl" onSelect={handleSendFollowup} />
                                    ) : null)}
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

            {embedded || isIncognito ? null : (
                <ChatHistoryPanel
                    open={isHistoryOpen}
                    onClose={() => setIsHistoryOpen(false)}
                    onExited={() => {
                        textareaRef.current?.focus();
                    }}
                    activeSessionId={effectiveSessionId}
                    streamingSessionId={streamingSessionId}
                    onNewChat={handleNewSession}
                    onArchive={(archivedSessionId) => {
                        if (archivedSessionId === effectiveSessionId) setIsArchived(true);
                    }}
                />
            )}
        </RenderClientToolContext.Provider>
    );
}
