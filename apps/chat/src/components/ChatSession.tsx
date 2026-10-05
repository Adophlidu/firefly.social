'use client';

import { IS_PRODUCTION } from '@dimensiondev/constants';
import type { ChatCommand } from '@dimensiondev/ui/ChatCommandMenu';
import { ChatInput } from '@dimensiondev/ui/ChatInput';
import type { ChatToastState } from '@dimensiondev/ui/ChatToast';
import { ClientToolCard } from '@dimensiondev/ui/ClientToolCard';
import { rememberInputResponse } from '@dimensiondev/ui/inputResponseStore';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { isComposerSendBlocked } from '@dimensiondev/ui/turnActivity';
import {
    type ClientToolInvocation,
    composeUserMessageText,
    splitUserMessageText,
    toUserClientToolInvocation,
} from '@dimensiondev/ui/userClientTools';
import { classNames } from '@dimensiondev/utils/classNames';
import {
    ArchiveBoxIcon,
    ArrowDownIcon,
    ArrowUpTrayIcon,
    CheckIcon,
    ClockIcon,
    PaperAirplaneIcon,
    PencilSquareIcon,
    UserPlusIcon,
} from '@heroicons/react/24/outline';
import { Trans, useLingui } from '@lingui/react/macro';
import { ClientError, type EveMessage, parseInputResponses } from 'eve/client';
import { openConversationInputs, useEveAgent } from 'eve/react';
import { useRouter } from 'next/navigation.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ChatHistoryPanel } from '#/components/ChatHistoryPanel.js';
import { ChatModelIcon } from '#/components/ChatModelIcon.js';
import { MessageList, type MessageListHandle } from '#/components/MessageList.js';
import { StarterPrompts } from '#/components/StarterPrompts.js';
import { EVE_HOST } from '#/constants.js';
import { useRafCoalescedValue } from '#/hooks/useRafCoalescedValue.js';
import { useSendQueue } from '#/hooks/useSendQueue.js';
import { useTurnCompletionNotification } from '#/hooks/useTurnCompletionNotification.js';
import { type ChatSessionHistory, clearSession, compactSession } from '#/lib/api.js';
import { getAuthHeaders } from '#/lib/auth.js';
import { fetchChatInviteUrl } from '#/lib/chatInvite.js';
import { createChatReducer, setPendingOptimisticUserTurn } from '#/lib/chatReducer.js';
import { createClearCommandMessage, isClearCommandMessage, localClearCommandMessageId } from '#/lib/clearCommand.js';
import {
    createCompactCommandMessage,
    isCompactCommandMessage,
    localCompactCommandMessageId,
} from '#/lib/compactCommand.js';
import {
    isEmbedded,
    isHostComposeMessage,
    isHostFocusComposerMessage,
    isHostSessionArchivedMessage,
    requestHostCloseMediaViewer,
    requestHostComposeReady,
    requestHostLogin,
    requestHostNewChat,
    requestHostOpenCredentials,
    requestHostOpenHistory,
    requestHostRefreshMediaViewer,
    requestHostSessionSync,
    requestHostStreamingStatus,
    requestHostSyncMediaViewerEntries,
} from '#/lib/iframeBridge.js';
import {
    buildImageUserContent,
    CHAT_IMAGE_ACCEPT,
    type ImageAttachmentDraft,
    isAcceptedImageType,
    MAX_CHAT_IMAGES,
    prepareImageAttachment,
} from '#/lib/imageAttachments.js';
import { getStoredModelId, setStoredModelId } from '#/lib/modelPreference.js';
import {
    type ChatModelId,
    DEFAULT_CHAT_MODEL_ID,
    getChatModelOption,
    getChatModelOptions,
    parseChatModelId,
} from '#/lib/models.js';
import { answerFromComposer } from '#/lib/pendingQuestion.js';
import { getRegenerateTurn } from '#/lib/regenerate.js';
import { collectFileWriteSignature, collectSandboxPreviews } from '#/lib/sandboxPreview.js';
import { draftToPendingUserMessage, hasDraftContent } from '#/lib/sendQueue.js';
import { isTelegramSession } from '#/lib/sessionChannel.js';

const TOAST_DURATION_MS = 4000;
const FILE_WRITE_REFRESH_DEBOUNCE_MS = 400;
const chatReducer = createChatReducer();

interface ChatSessionProps {
    sessionId: string | null;
    initialData: ChatSessionHistory | null;
    /** Remount this blank chat when Next still thinks we are on `/`. */
    onResetBlankChat: () => void;
}

/**
 * A reload hydrates the durable event prefix into `useEveAgent` and asks it to
 * `resume`: eve replays the stream from the saved cursor, follows a turn that
 * is still running, and settles straight to `ready` when the tail is idle.
 */
export function ChatSession({ sessionId, initialData, onResetBlankChat }: ChatSessionProps) {
    const { t } = useLingui();
    const router = useRouter();
    const COMMANDS: ChatCommand[] = [
        { name: 'compact', description: t`Compact older conversation history` },
        { name: 'clear', description: t`Clear conversation history` },
    ];
    const [embedded, setEmbedded] = useState(false);
    const [inviteUrl, setInviteUrl] = useState<string | null>(null);
    const [inviteCopied, setInviteCopied] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [value, setValue] = useState('');
    const [attachments, setAttachments] = useState<ImageAttachmentDraft[]>([]);
    // The entity card attached from a Firefly detail page, sent as a
    // firefly-ui comment ahead of the typed text.
    const [contextCard, setContextCard] = useState<ClientToolInvocation | null>(null);
    // Text selected in an assistant reply ("Ask Firefly AI"), sent as a quote
    // ahead of the typed question.
    const [quote, setQuote] = useState<string | null>(null);
    const [toast, setToast] = useState<ChatToastState | null>(null);
    // The last transport failure, kept apart from `agent.error` so a stale
    // one can be cleared by the next send without touching the hook's state.
    const [streamError, setStreamError] = useState<Error | null>(null);
    // Mirrors the `sessionId` prop until a brand-new chat's id becomes known
    // (see the effect below); used for the history panel's active-thread
    // highlight so it doesn't wait for the URL-driven prop it deliberately
    // never gets.
    const [effectiveSessionId, setEffectiveSessionId] = useState(sessionId);
    const [isArchived, setIsArchived] = useState(initialData?.session.isArchived ?? false);
    const isTelegram = isTelegramSession(initialData?.session);
    const isReadOnly = isArchived || isTelegram;
    // A `/clear` whose `context.cleared` has not reached the store yet: hide
    // the turns it dropped and show the command in their place.
    const [localClear, setLocalClear] = useState<{ hiddenIds: ReadonlySet<string>; message: EveMessage } | null>(null);
    // A `/compact` whose `compaction.completed` has not reached the store yet.
    const [localCompact, setLocalCompact] = useState<{ knownIds: ReadonlySet<string>; message: EveMessage } | null>(
        null,
    );
    const [isFollowingBottom, setIsFollowingBottom] = useState(true);
    const [selectedModelId, setSelectedModelId] = useState<ChatModelId>(() =>
        !IS_PRODUCTION && sessionId ? getStoredModelId(sessionId) : DEFAULT_CHAT_MODEL_ID,
    );
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const messageListRef = useRef<MessageListHandle>(null);
    const attachmentsRef = useRef(attachments);
    attachmentsRef.current = attachments;
    const createdUrlsRef = useRef(new Set<string>());
    // Stop (or a settled turn) releases a last-row that stayed `streaming`
    // after the client store went idle, so the composer does not stay locked.
    const [releasedStreamingMessageId, setReleasedStreamingMessageId] = useState<string | null>(null);
    const { pending, pendingRef, enqueue, dropFirst, clear: clearSendQueue } = useSendQueue();
    const outgoingRef = useRef(false);
    const selectedModelIdRef = useRef(selectedModelId);
    selectedModelIdRef.current = selectedModelId;

    useEffect(() => {
        setEmbedded(isEmbedded());
    }, []);

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), TOAST_DURATION_MS);
        return () => clearTimeout(timer);
    }, [toast]);

    useEffect(() => {
        if (!inviteCopied) return;
        const timer = setTimeout(() => setInviteCopied(false), 1000);
        return () => clearTimeout(timer);
    }, [inviteCopied]);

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
            if (event.origin !== window.location.origin) return;
            if (!isHostFocusComposerMessage(event.data)) return;
            textareaRef.current?.focus();
        };
        window.addEventListener('message', listener);
        return () => window.removeEventListener('message', listener);
    }, []);

    useEffect(() => {
        const listener = (event: MessageEvent) => {
            if (event.origin !== window.location.origin) return;
            if (!isHostSessionArchivedMessage(event.data)) return;
            if (event.data.sessionId !== effectiveSessionId) return;
            setIsArchived(true);
        };
        window.addEventListener('message', listener);
        return () => window.removeEventListener('message', listener);
    }, [effectiveSessionId]);

    const handleAgentError = useCallback(
        (error: Error) => {
            setStreamError(error);
            if (error instanceof ClientError && error.status === 401) {
                setToast({ type: 'error', message: t`Sign in to continue.` });
                requestHostLogin();
            }
        },
        [t],
    );

    // The model rides on a per-request header, and eve re-resolves a headers
    // function before every request (stream reconnects included), so reading
    // the ref here is what makes a model switched mid-thread apply to the
    // next turn without remounting the hook.
    const requestHeaders = useCallback(
        async () => ({ ...(await getAuthHeaders()), 'x-firefly-model': selectedModelIdRef.current }),
        [],
    );

    const agent = useEveAgent({
        host: EVE_HOST,
        headers: requestHeaders,
        reducer: chatReducer,
        initialEvents: initialData?.events,
        initialSession: initialData
            ? { sessionId: initialData.session.sessionId, streamIndex: initialData.events.length }
            : undefined,
        resume: initialData !== null,
        onError: handleAgentError,
    });
    const isResuming = agent.status === 'resuming';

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
        setStoredModelId(liveSessionId, selectedModelId);
        const path = window.location.pathname.replace(/\/$/, '');
        window.history.replaceState(null, '', `${path}/${liveSessionId}`);
    }, [sessionId, agent.session?.sessionId, effectiveSessionId, selectedModelId]);

    // Same reasoning as the effect above, but for the HOST's own top-level URL:
    // when embedded, that's the address bar the user actually refreshes, and
    // it's a different document than this one — a `history.replaceState` call
    // here never touches it. Fires whenever effectiveSessionId is non-null for
    // any reason (a brand-new chat's id just arrived above, a thread opened
    // directly from a URL, or one picked from the history panel), so the host
    // stays in sync regardless of how this session became the active one.
    useEffect(() => {
        if (!effectiveSessionId) return;
        requestHostSessionSync(effectiveSessionId);
    }, [effectiveSessionId]);

    const send = agent.send;
    const respond = agent.respond;
    const messages = agent.data.messages;
    const streamEvents = agent.events;
    const lastMessage = messages.at(-1);
    // An approval, a question or a sign-in keeps its turn open (`turn.waiting`)
    // rather than ending it, so the store reads as streaming until the person
    // acts. The composer stays usable then: typing is how a question is
    // answered, and a message that matches no option cancels a pending approval
    // and reaches the model instead — the server routes it either way.
    const conversation = agent.conversation;
    const activeTurnId = conversation.activeTurnId;
    const waitingInputs =
        activeTurnId !== undefined && conversation.turns[activeTurnId]?.waiting === true
            ? openConversationInputs(conversation).filter((input) => input.turnId === activeTurnId)
            : [];
    const isWaitingOnInput = waitingInputs.length > 0;
    // The one question the turn is holding on, if that is what it holds on.
    // Text typed into the composer then is that question's answer, and has to
    // go out as one: sent as a message, the server consumes it as the answer
    // and never echoes it back, so the optimistic bubble would wait forever.
    const pendingQuestion =
        waitingInputs.length === 1 && waitingInputs[0]?.request.kind === 'question'
            ? waitingInputs[0].request
            : undefined;
    const isBusy =
        !isWaitingOnInput && isComposerSendBlocked(agent.status, lastMessage, isResuming, releasedStreamingMessageId);
    const status = isResuming ? 'streaming' : agent.status;
    const streamingSessionId = isBusy ? effectiveSessionId : null;
    const isBusyRef = useRef(isBusy);
    isBusyRef.current = isBusy;
    const isWaitingOnInputRef = useRef(isWaitingOnInput);
    isWaitingOnInputRef.current = isWaitingOnInput;
    const pendingQuestionRef = useRef(pendingQuestion);
    pendingQuestionRef.current = pendingQuestion;

    const lastAssistantMessage = useMemo(
        () => [...messages].reverse().find((message) => message.role === 'assistant'),
        [messages],
    );
    useTurnCompletionNotification({
        isBusy,
        lastAssistantMessage,
        sessionId: effectiveSessionId,
        embedded,
    });

    useEffect(() => {
        if (!embedded || !effectiveSessionId) return;
        requestHostStreamingStatus(effectiveSessionId, isBusy);
        return () => {
            requestHostStreamingStatus(effectiveSessionId, false);
        };
    }, [embedded, effectiveSessionId, isBusy]);

    const displayError = (agent.status === 'error' ? agent.error : undefined) ?? streamError ?? undefined;
    const visibleMessages = useMemo(() => {
        let next = messages;
        if (localClear) {
            const kept = messages.filter((message) => !localClear.hiddenIds.has(message.id));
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
    }, [localClear, localCompact, messages]);
    const visibleMessagesRef = useRef(visibleMessages);
    visibleMessagesRef.current = visibleMessages;
    const pendingOutgoing = useMemo(() => pending.map(draftToPendingUserMessage), [pending]);
    const liveThread = useMemo(
        () => ({ events: streamEvents, messages: visibleMessages }),
        [streamEvents, visibleMessages],
    );
    const displayThread = useRafCoalescedValue(liveThread, isBusy);
    const displayMessages = useMemo(
        () => (pendingOutgoing.length === 0 ? displayThread.messages : [...displayThread.messages, ...pendingOutgoing]),
        [displayThread.messages, pendingOutgoing],
    );
    const hasMessages = visibleMessages.length > 0 || pendingOutgoing.length > 0;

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
    const availableCommands = hasMessages ? COMMANDS : [];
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

    const handleAddFiles = useCallback(
        async (incoming: readonly File[]) => {
            for (const file of incoming) {
                if (attachmentsRef.current.length >= MAX_CHAT_IMAGES) {
                    setToast({ type: 'info', message: t`You can attach up to 4 images.` });
                    break;
                }
                const result = await prepareImageAttachment(file);
                if (!result.ok) {
                    let message = t`Could not attach that image.`;
                    if (result.error.kind === 'unsupported-type') message = t`That file type is not supported.`;
                    else if (result.error.kind === 'too-large') message = t`Image is too large.`;
                    setToast({ type: 'error', message });
                    continue;
                }
                createdUrlsRef.current.add(result.draft.previewUrl);
                const next = [...attachmentsRef.current, result.draft];
                attachmentsRef.current = next;
                setAttachments(next);
            }
        },
        [t],
    );

    const handleRemoveAttachment = useCallback((id: string) => {
        const next = attachmentsRef.current.filter((attachment) => attachment.id !== id);
        const removed = attachmentsRef.current.find((attachment) => attachment.id === id);
        if (removed) {
            createdUrlsRef.current.delete(removed.previewUrl);
            URL.revokeObjectURL(removed.previewUrl);
        }
        attachmentsRef.current = next;
        setAttachments(next);
    }, []);

    const dispatchSend = useCallback(
        (text: string, images: readonly ImageAttachmentDraft[]) => {
            outgoingRef.current = true;
            isBusyRef.current = true;
            setToast(null);
            setStreamError(null);
            setPendingOptimisticUserTurn(
                images.length
                    ? {
                          text,
                          files: images.map((image) => ({
                              mediaType: image.mediaType,
                              url: image.previewUrl,
                              filename: image.filename,
                              size: image.size,
                          })),
                      }
                    : null,
            );
            const payload = images.length ? buildImageUserContent(text, images) : text;
            // Queue, not steer: a follow-up waits for the running turn instead
            // of being folded into it. The local send queue already holds
            // messages until the turn settles; this keeps a send that races the
            // end of a turn from steering it. A turn waiting on the person is
            // the exception — the hook accepts only steer while a turn is open,
            // and the server answers the question or drops the approval with it.
            void send(payload, { turnPolicy: isWaitingOnInputRef.current ? 'steer' : 'queue' }).catch(() => {
                outgoingRef.current = false;
                isBusyRef.current = false;
                setPendingOptimisticUserTurn(null);
                const restored = splitUserMessageText(text);
                setValue(restored.text);
                setContextCard(restored.invocation);
                setQuote(restored.quote);
                attachmentsRef.current = [...images];
                setAttachments([...images]);
            });
        },
        [send],
    );

    const flushNextQueued = useCallback(() => {
        if (isBusyRef.current || outgoingRef.current) return;

        const next = pendingRef.current[0];
        if (!next) return;
        dropFirst();
        dispatchSend(next.text, next.attachments);
    }, [dispatchSend, dropFirst, pendingRef]);

    useEffect(() => {
        if (isBusy) {
            outgoingRef.current = false;
            return;
        }
        flushNextQueued();
    }, [flushNextQueued, isBusy, pending]);

    const clearComposerDraft = () => {
        setValue('');
        setContextCard(null);
        setQuote(null);
        setAttachments([]);
        attachmentsRef.current = [];
    };

    const handleSend = () => {
        const answer = pendingQuestionRef.current && answerFromComposer(pendingQuestionRef.current, value.trim());
        if (answer && attachmentsRef.current.length === 0) {
            clearComposerDraft();
            handleRespond(answer);
            return;
        }
        // A quote only frames a question; it never goes out on its own.
        if (quote && !value.trim()) return;
        const message = composeUserMessageText(contextCard, value.trim(), quote);
        const images = attachmentsRef.current;
        if (!hasDraftContent(message, images)) return;
        clearComposerDraft();
        if (isBusyRef.current) {
            enqueue(message, images);
            return;
        }
        dispatchSend(message, images);
    };

    // A card handed over by the host ("Ask Firefly AI" on a detail page): a
    // preset prompt goes out right away, "ask anything" just attaches it.
    const handleHostCompose = useCallback(
        (card: ClientToolInvocation, prompt: string, autoSend: boolean) => {
            if (autoSend && prompt && !isBusyRef.current) {
                dispatchSend(composeUserMessageText(card, prompt), []);
                return;
            }
            setContextCard(card);
            if (prompt) setValue(prompt);
            textareaRef.current?.focus();
        },
        [dispatchSend],
    );
    const handleHostComposeRef = useRef(handleHostCompose);
    handleHostComposeRef.current = handleHostCompose;

    // Only a blank chat takes a handoff; announce readiness once listening.
    useEffect(() => {
        if (sessionId !== null || initialData !== null) return;
        let consumed = false;
        const listener = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || event.source !== window.parent) return;
            if (consumed || !isHostComposeMessage(event.data)) return;
            const card = toUserClientToolInvocation(event.data.tool);
            if (!card) return;
            consumed = true;
            handleHostComposeRef.current(card, event.data.prompt?.trim() ?? '', event.data.autoSend === true);
        };
        window.addEventListener('message', listener);
        requestHostComposeReady();
        return () => window.removeEventListener('message', listener);
    }, [sessionId, initialData]);

    useEffect(() => {
        let active = true;
        fetchChatInviteUrl()
            .then((url) => {
                if (active) setInviteUrl(url);
            })
            .catch(() => {
                // No invite button when the check fails.
            });
        return () => {
            active = false;
        };
    }, []);

    const handleRespond = useCallback(
        (response: { requestId: string; optionId?: string; text?: string }) => {
            setStreamError(null);
            rememberInputResponse(response);
            void respond(parseInputResponses([response]));
        },
        [respond],
    );

    const handleShareMessage = useCallback(() => {
        setToast({ type: 'info', message: t`Share is coming soon.` });
    }, [t]);

    // Only the latest reply offers this, so it resends the user turn behind it
    // as a new turn; the earlier answer stays in the thread.
    const handleReloadMessage = useCallback(() => {
        if (isBusyRef.current || outgoingRef.current || isWaitingOnInputRef.current) return;
        const turn = getRegenerateTurn(visibleMessagesRef.current);
        if (!turn) return;
        outgoingRef.current = true;
        isBusyRef.current = true;
        setToast(null);
        setStreamError(null);
        setPendingOptimisticUserTurn(turn.files.length ? { text: turn.text, files: turn.files } : null);
        void send(turn.message, { turnPolicy: 'queue' }).catch(() => {
            outgoingRef.current = false;
            isBusyRef.current = false;
            setPendingOptimisticUserTurn(null);
        });
    }, [send]);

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
            if (isBusyRef.current) {
                enqueue(text, []);
                return;
            }
            dispatchSend(text, []);
        },
        [dispatchSend, enqueue],
    );

    // The host renders the credential manager outside this iframe so its
    // backdrop covers the real viewport (same split as openHistory). Only wired
    // when embedded — a standalone load passes no `onBindCredential`, so the
    // bind card just shows its instruction text.
    const handleBindCredential = useCallback((provider: string, resumeCallback: string | undefined) => {
        requestHostOpenCredentials(provider, resumeCallback);
    }, []);

    const handleSelectModel = (modelId: ChatModelId) => {
        setSelectedModelId(modelId);
        if (effectiveSessionId) setStoredModelId(effectiveSessionId, modelId);
    };

    const handleShare = async () => {
        // window.location here is this app's own document — reachable directly
        // only outside an iframe. Embedded, the link a user actually wants is the
        // HOST page's URL, which this same-origin reverse proxy shares an origin
        // with: swap this app's own /chat-iframe basePath for the host's /chat.
        const shareUrl = embedded
            ? `${window.location.origin}${window.location.pathname.replace(/^\/chat-iframe/, '/chat')}`
            : window.location.href;
        try {
            await navigator.clipboard.writeText(shareUrl);
            setToast({ type: 'success', message: t`Link copied.` });
        } catch {
            setToast({ type: 'error', message: t`Could not copy the link.` });
        }
    };

    const handleCopyInviteLink = async () => {
        if (!inviteUrl) return;
        try {
            await navigator.clipboard.writeText(inviteUrl);
            setInviteCopied(true);
        } catch {
            setToast({ type: 'error', message: t`Could not copy the link.` });
        }
    };

    const handleNewSession = () => {
        // Already a blank new chat — remounting just flashes the empty page.
        if (sessionId === null && !effectiveSessionId) return;
        requestHostCloseMediaViewer();
        requestHostNewChat();
        // Session id was mirrored with replaceState, so Next still considers
        // this the `/` route — push('/') is a no-op and would keep the live
        // agent. Bump ChatPage's key instead so this remounts empty.
        if (sessionId === null) {
            onResetBlankChat();
            return;
        }
        router.push('/');
    };

    const liveSessionId = () => agent.session?.sessionId ?? effectiveSessionId;

    const handleCompact = async () => {
        const id = liveSessionId();
        if (!id) return;

        try {
            await compactSession(id);
            setLocalCompact({
                knownIds: new Set(messages.filter(isCompactCommandMessage).map((message) => message.id)),
                message: createCompactCommandMessage(localCompactCommandMessageId()),
            });
        } catch (error) {
            setToast({ type: 'error', message: error instanceof Error ? error.message : t`Compact failed.` });
        }
    };

    const handleClear = async () => {
        const id = liveSessionId();
        if (!id) return;

        try {
            await clearSession(id);
            setLocalCompact(null);
            setLocalClear({
                hiddenIds: new Set(messages.map((message) => message.id)),
                message: createClearCommandMessage(localClearCommandMessageId()),
            });

            for (const draft of pending) {
                for (const image of draft.attachments) {
                    createdUrlsRef.current.delete(image.previewUrl);
                    URL.revokeObjectURL(image.previewUrl);
                }
            }

            clearSendQueue();
        } catch (error) {
            setToast({ type: 'error', message: error instanceof Error ? error.message : t`Clear failed.` });
        }
    };

    const handleStop = () => {
        if (lastMessage?.role === 'assistant' && lastMessage.metadata?.status === 'streaming') {
            setReleasedStreamingMessageId(lastMessage.id);
        }
        // Durable, guarded by the turn the hook is following, and it keeps the
        // local stream attached so `turn.cancelled` can settle the in-flight
        // assistant message. Nothing to do before the first turn has an id.
        if (!agent.session?.sessionId) return;
        void agent.cancel().catch((error: unknown) => {
            setToast({ type: 'error', message: error instanceof Error ? error.message : t`Cancel failed.` });
        });
    };

    const handleSelectCommand = (name: string) => {
        setValue('');
        if (name === 'clear') void handleClear();
        else if (name === 'compact') void handleCompact();
        textareaRef.current?.focus();
    };

    const composer = (
        <ChatInput
            className="max-w-2xl"
            textareaRef={textareaRef}
            autoFocus
            filled={hasMessages}
            value={value}
            onChange={setValue}
            attachments={attachments}
            onRemoveAttachment={handleRemoveAttachment}
            onAddFiles={handleAddFiles}
            fileAccept={CHAT_IMAGE_ACCEPT}
            acceptFile={(file) => isAcceptedImageType(file.type)}
            attachDisabled={attachments.length >= MAX_CHAT_IMAGES}
            isBusy={isBusy}
            onSend={handleSend}
            onStop={handleStop}
            commands={availableCommands}
            onSelectCommand={handleSelectCommand}
            modelSelector={
                !IS_PRODUCTION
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
            toast={toast}
            onDismissToast={() => setToast(null)}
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
        <>
            <div
                className={classNames('flex size-full min-h-0 flex-col overflow-hidden', {
                    'md:border-r md:border-line': !embedded,
                })}
            >
                <div className="flex items-center justify-end gap-3 p-4 md:px-6">
                    {inviteUrl && !hasMessages ? (
                        <Tooltip content={t`Copy invite link`} placement="top">
                            <button
                                type="button"
                                aria-label={t`Copy invite link`}
                                className="rounded p-1 text-main hover:bg-lightBg"
                                onClick={() => void handleCopyInviteLink()}
                            >
                                {inviteCopied ? (
                                    <CheckIcon width={20} height={20} />
                                ) : (
                                    <UserPlusIcon width={20} height={20} />
                                )}
                            </button>
                        </Tooltip>
                    ) : null}
                    {hasMessages ? (
                        <div className="flex items-center gap-3">
                            <Tooltip content={t`Share`} placement="top">
                                <button
                                    type="button"
                                    aria-label={t`Share`}
                                    className="rounded p-1 text-main hover:bg-lightBg"
                                    onClick={() => void handleShare()}
                                >
                                    <ArrowUpTrayIcon width={20} height={20} />
                                </button>
                            </Tooltip>
                            <Tooltip content={t`History`} placement="top">
                                <button
                                    type="button"
                                    aria-label={t`History`}
                                    className="rounded p-1 text-main hover:bg-lightBg"
                                    onClick={openHistory}
                                >
                                    <ClockIcon width={20} height={20} />
                                </button>
                            </Tooltip>
                            <Tooltip content={t`New chat`} placement="top">
                                <button
                                    type="button"
                                    aria-label={t`New chat`}
                                    className="rounded p-1 text-main hover:bg-lightBg"
                                    onClick={handleNewSession}
                                >
                                    <PencilSquareIcon width={20} height={20} />
                                </button>
                            </Tooltip>
                        </div>
                    ) : (
                        <button
                            type="button"
                            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-main hover:bg-lightBg"
                            onClick={openHistory}
                        >
                            <ClockIcon width={20} height={20} />
                            <Trans>History</Trans>
                        </button>
                    )}
                </div>

                {hasMessages ? (
                    <MessageList
                        ref={messageListRef}
                        messages={displayMessages}
                        events={displayThread.events}
                        status={status}
                        error={displayError}
                        onRespond={handleRespond}
                        onShare={IS_PRODUCTION ? undefined : handleShareMessage}
                        onReload={handleReloadMessage}
                        sessionId={effectiveSessionId}
                        onSendFollowup={isReadOnly ? undefined : handleSendFollowup}
                        onBindCredential={embedded ? handleBindCredential : undefined}
                        onFollowingChange={setIsFollowingBottom}
                        onAskSelection={isReadOnly ? undefined : handleAskSelection}
                        readOnly={isTelegram}
                        className="min-h-0 flex-1 px-4 pb-4 md:px-6"
                    />
                ) : null}

                <div
                    className={classNames({
                        'relative flex w-full flex-col items-center px-4 pb-4 md:px-6': hasMessages,
                        // Sit slightly above geometric center — true centering reads as too low.
                        'flex flex-1 flex-col items-center justify-center gap-6 px-4 pb-24': !hasMessages,
                    })}
                >
                    {hasMessages ? (
                        !isReadOnly && !isFollowingBottom ? (
                            <Tooltip content={t`Scroll to bottom`} placement="top">
                                <button
                                    type="button"
                                    aria-label={t`Scroll to bottom`}
                                    className="absolute bottom-full left-1/2 z-10 mb-3 flex size-8 -translate-x-1/2 items-center justify-center rounded-full border border-line bg-primaryBottom text-main shadow-popover transition-transform hover:scale-105 active:scale-95"
                                    onClick={() => messageListRef.current?.scrollToBottom()}
                                >
                                    <ArrowDownIcon width={16} height={16} strokeWidth={2} />
                                </button>
                            </Tooltip>
                        ) : null
                    ) : (
                        <div className="mb-2 flex items-center gap-2 text-main">
                            <span className="text-2xl">
                                <Trans>Web3, answered.</Trans>
                            </span>
                        </div>
                    )}
                    {hasMessages ? (
                        <p className="mb-2 max-w-2xl text-center text-[11px] text-second">
                            <Trans>Firefly AI can make mistakes. Always do your own research.</Trans>
                        </p>
                    ) : null}
                    {hasMessages && isReadOnly ? (
                        <div className="flex w-full max-w-2xl flex-col items-center gap-2 rounded-3xl border border-secondaryLine bg-lightBg px-5 py-6 text-center">
                            {isArchived ? (
                                <>
                                    <ArchiveBoxIcon width={20} height={20} className="text-second" />
                                    <p className="text-sm text-second">
                                        <Trans>This conversation is archived.</Trans>
                                    </p>
                                </>
                            ) : (
                                <>
                                    <PaperAirplaneIcon width={20} height={20} className="text-second" />
                                    <p className="text-sm text-second">
                                        <Trans>This conversation is from Telegram. Continue it in Telegram.</Trans>
                                    </p>
                                </>
                            )}
                        </div>
                    ) : (
                        composer
                    )}
                    {hasMessages ? null : <StarterPrompts className="max-w-2xl" onSelect={handleSendFollowup} />}
                </div>
            </div>

            {embedded ? null : (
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
        </>
    );
}
