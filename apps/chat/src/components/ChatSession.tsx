'use client';

import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { type ChatCommand, ChatCommandMenu } from '@dimensiondev/ui/ChatCommandMenu';
import { ChatModelMenu } from '@dimensiondev/ui/ChatModelMenu';
import { ChatToast, type ChatToastState } from '@dimensiondev/ui/ChatToast';
import { rememberInputResponse } from '@dimensiondev/ui/inputResponseStore';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { isComposerSendBlocked } from '@dimensiondev/ui/turnActivity';
import { classNames } from '@dimensiondev/utils/classNames';
import {
    ArchiveBoxIcon,
    ArrowDownIcon,
    ArrowUpIcon,
    ArrowUpTrayIcon,
    ChevronDownIcon,
    ClockIcon,
    PaperClipIcon,
    PencilSquareIcon,
    PlusIcon,
    SparklesIcon,
    StopIcon,
} from '@heroicons/react/24/outline';
import { Trans, useLingui } from '@lingui/react/macro';
import { ClientError, type MessageStreamEvent } from 'eve/client';
import { useEveAgent } from 'eve/react';
import { useRouter } from 'next/navigation.js';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { ChatHistoryPanel } from '#/components/ChatHistoryPanel.js';
import { ChatModelIcon } from '#/components/ChatModelIcon.js';
import { ComposerImageStrip } from '#/components/ComposerImageStrip.js';
import { MessageList, type MessageListHandle } from '#/components/MessageList.js';
import { EVE_HOST } from '#/constants.js';
import { useRafCoalescedValue } from '#/hooks/useRafCoalescedValue.js';
import { useResumeInFlightTurn } from '#/hooks/useResumeInFlightTurn.js';
import { cancelSession, type ChatSessionHistory, clearSession, compactSession, resetSession } from '#/lib/api.js';
import { getAuthHeaders } from '#/lib/auth.js';
import { createChatReducer, setPendingOptimisticUserTurn } from '#/lib/chatReducer.js';
import {
    isEmbedded,
    isHostFocusComposerMessage,
    isHostSessionArchivedMessage,
    requestHostCloseMediaViewer,
    requestHostLogin,
    requestHostNewChat,
    requestHostOpenHistory,
    requestHostSessionSync,
    requestHostStreamingStatus,
    requestHostSyncMediaViewerEntries,
} from '#/lib/iframeBridge.js';
import {
    buildImageUserContent,
    CHAT_IMAGE_ACCEPT,
    filesFromDataTransfer,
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
import { appendStreamEvents, applyNewStreamEvents, withResumedEvents } from '#/lib/resumeInFlightTurn.js';
import { collectSandboxPreviews } from '#/lib/sandboxPreview.js';

const MIN_INPUT_HEIGHT_PX = 24;
const MAX_INPUT_HEIGHT_PX = 200;

const TOAST_DURATION_MS = 4000;
const chatReducer = createChatReducer();

interface ChatSessionProps {
    sessionId: string | null;
    initialData: ChatSessionHistory | null;
    /** Remount this blank chat when Next still thinks we are on `/`. */
    onResetBlankChat: () => void;
}

interface ChatSessionViewProps extends ChatSessionProps {
    readonly onResumeSettled: (extra: readonly MessageStreamEvent[]) => void;
    readonly skipResume: boolean;
}

/**
 * Reloads hydrate the durable event prefix into `useEveAgent`, which does not
 * follow an in-flight turn on mount. After a resumed stream settles, remount
 * the view so the hook's cursor matches the completed log.
 */
export function ChatSession({ sessionId, initialData, onResetBlankChat }: ChatSessionProps) {
    const [boot, setBoot] = useState({ generation: 0, history: initialData });

    return (
        <ChatSessionView
            key={boot.generation}
            sessionId={sessionId}
            initialData={boot.history}
            skipResume={boot.generation > 0}
            onResetBlankChat={onResetBlankChat}
            onResumeSettled={(extra) => {
                setBoot((current) => {
                    if (!current.history) return current;
                    return {
                        generation: current.generation + 1,
                        history: withResumedEvents(current.history, extra),
                    };
                });
            }}
        />
    );
}

function ChatSessionView({
    sessionId,
    initialData,
    onResetBlankChat,
    onResumeSettled,
    skipResume,
}: ChatSessionViewProps) {
    const { t } = useLingui();
    const router = useRouter();
    const COMMANDS: ChatCommand[] = [
        { name: 'compact', description: t`Compact older conversation history` },
        { name: 'reset', description: t`Retire this conversation and start fresh` },
        { name: 'clear', description: t`Clear conversation history` },
    ];
    const [embedded, setEmbedded] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [value, setValue] = useState('');
    const [attachments, setAttachments] = useState<ImageAttachmentDraft[]>([]);
    const [isDraggingOver, setIsDraggingOver] = useState(false);
    const [highlightedCommandIndex, setHighlightedCommandIndex] = useState(0);
    const [isCommandMenuOpen, setIsCommandMenuOpen] = useState(false);
    const [toast, setToast] = useState<ChatToastState | null>(null);
    // Resume failures live on a sidecar Client, not `agent.error`. Keep them
    // here so the thread can still show the message after the follower stops.
    const [streamError, setStreamError] = useState<Error | null>(null);
    // Mirrors the `sessionId` prop until a brand-new chat's id becomes known
    // (see the effect below); used for the history panel's active-thread
    // highlight so it doesn't wait for the URL-driven prop it deliberately
    // never gets.
    const [effectiveSessionId, setEffectiveSessionId] = useState(sessionId);
    const [isArchived, setIsArchived] = useState(initialData?.session.isArchived ?? false);
    const [clearedMessageIds, setClearedMessageIds] = useState<ReadonlySet<string> | null>(null);
    const [isFollowingBottom, setIsFollowingBottom] = useState(true);
    const [selectedModelId, setSelectedModelId] = useState<ChatModelId>(() =>
        sessionId ? getStoredModelId(sessionId) : DEFAULT_CHAT_MODEL_ID,
    );
    const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const commandMenuRef = useRef<HTMLDivElement>(null);
    const commandButtonRef = useRef<HTMLDivElement>(null);
    const modelMenuRef = useRef<HTMLDivElement>(null);
    const modelButtonRef = useRef<HTMLDivElement>(null);
    const messageListRef = useRef<MessageListHandle>(null);
    const isComposingRef = useRef(false);
    const attachmentsRef = useRef(attachments);
    attachmentsRef.current = attachments;
    const createdUrlsRef = useRef(new Set<string>());
    // Stop (or a settled turn) releases a last-row that stayed `streaming`
    // after the client store went idle, so the composer does not stay locked.
    const [releasedStreamingMessageId, setReleasedStreamingMessageId] = useState<string | null>(null);

    const commandQuery = value.startsWith('/') && !value.slice(1).includes(' ') ? value.slice(1) : null;

    useOnClickOutside([commandButtonRef, commandMenuRef, textareaRef], () => setIsCommandMenuOpen(false));
    useOnClickOutside([modelButtonRef, modelMenuRef], () => setIsModelMenuOpen(false));

    useEffect(() => {
        setEmbedded(isEmbedded());
    }, []);

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), TOAST_DURATION_MS);
        return () => clearTimeout(timer);
    }, [toast]);

    useEffect(
        () => () => {
            for (const url of createdUrlsRef.current) URL.revokeObjectURL(url);
        },
        [],
    );

    useLayoutEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        textarea.style.height = 'auto';
        const nextHeight = Math.max(MIN_INPUT_HEIGHT_PX, Math.min(textarea.scrollHeight, MAX_INPUT_HEIGHT_PX));
        textarea.style.height = `${nextHeight}px`;
        textarea.style.overflowY = textarea.scrollHeight > MAX_INPUT_HEIGHT_PX ? 'auto' : 'hidden';
    }, [value]);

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

    const agent = useEveAgent({
        host: EVE_HOST,
        headers: getAuthHeaders,
        reducer: chatReducer,
        initialEvents: initialData?.events,
        initialSession: initialData
            ? {
                  continuationToken: initialData.session.continuationToken,
                  sessionId: initialData.session.sessionId,
                  streamIndex: initialData.events.length,
              }
            : undefined,
        onError: handleAgentError,
    });

    const { isResuming, overlayEvents } = useResumeInFlightTurn({
        continuationToken: initialData?.session.continuationToken,
        enabled: !skipResume,
        events: initialData?.events ?? [],
        onError: handleAgentError,
        onSettled: onResumeSettled,
        sessionId: initialData?.session.sessionId,
    });

    // A brand-new chat (sessionId prop null) gets its id from the first stream
    // event, not from the route. Once it's known, mirror it into the URL so a
    // refresh reopens this thread instead of starting over — via the raw
    // History API, not router.push/replace: those would navigate to
    // `[sessionId]/page.tsx` and remount this component (a new key, per
    // ChatPage), abandoning the live `useEveAgent` store mid-conversation for
    // no reason, since we're already looking at the right thread.
    useEffect(() => {
        if (sessionId !== null) return;
        const liveSessionId = agent.session.sessionId;
        if (!liveSessionId || liveSessionId === effectiveSessionId) return;
        setEffectiveSessionId(liveSessionId);
        setStoredModelId(liveSessionId, selectedModelId);
        const path = window.location.pathname.replace(/\/$/, '');
        window.history.replaceState(null, '', `${path}/${liveSessionId}`);
    }, [sessionId, agent.session.sessionId, effectiveSessionId, selectedModelId]);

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
    const messages = useMemo(
        () =>
            overlayEvents.length === 0
                ? agent.data.messages
                : applyNewStreamEvents(agent.data, initialData?.events ?? [], overlayEvents).messages,
        [agent.data, initialData?.events, overlayEvents],
    );
    const streamEvents = useMemo(
        () => (overlayEvents.length === 0 ? agent.events : appendStreamEvents(agent.events, overlayEvents)),
        [agent.events, overlayEvents],
    );
    const lastMessage = messages.at(-1);
    const isBusy = isComposerSendBlocked(agent.status, lastMessage, isResuming, releasedStreamingMessageId);
    const status = isResuming ? 'streaming' : agent.status;
    const streamingSessionId = isBusy ? effectiveSessionId : null;
    const isBusyRef = useRef(isBusy);
    isBusyRef.current = isBusy;

    useEffect(() => {
        if (!embedded || !effectiveSessionId) return;
        requestHostStreamingStatus(effectiveSessionId, isBusy);
        return () => {
            requestHostStreamingStatus(effectiveSessionId, false);
        };
    }, [embedded, effectiveSessionId, isBusy]);

    const displayError = (agent.status === 'error' ? agent.error : undefined) ?? streamError ?? undefined;
    const visibleMessages = useMemo(
        () => (clearedMessageIds ? messages.filter((message) => !clearedMessageIds.has(message.id)) : messages),
        [clearedMessageIds, messages],
    );
    const liveThread = useMemo(
        () => ({ events: streamEvents, messages: visibleMessages }),
        [streamEvents, visibleMessages],
    );
    const displayThread = useRafCoalescedValue(liveThread, isBusy);
    const displayMessages = displayThread.messages;
    const hasMessages = visibleMessages.length > 0;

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
    const availableCommands = hasMessages ? COMMANDS : [];
    const visibleCommands = isCommandMenuOpen
        ? commandQuery !== null
            ? availableCommands.filter((command) => command.name.startsWith(commandQuery))
            : availableCommands
        : [];
    const showCommandMenu = visibleCommands.length > 0;
    const showCommandEntry = availableCommands.length > 0;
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

    const canSend = Boolean(value.trim() || attachments.length);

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

    const handleSend = () => {
        const message = value.trim();
        const images = attachmentsRef.current;
        if ((!message && images.length === 0) || isBusyRef.current) return;
        isBusyRef.current = true;
        setValue('');
        setAttachments([]);
        attachmentsRef.current = [];
        setIsCommandMenuOpen(false);
        setToast(null);
        setStreamError(null);
        setPendingOptimisticUserTurn(
            images.length
                ? {
                      text: message,
                      files: images.map((image) => ({
                          mediaType: image.mediaType,
                          url: image.previewUrl,
                          filename: image.filename,
                          size: image.size,
                      })),
                  }
                : null,
        );
        const payload = images.length ? buildImageUserContent(message, images) : message;
        void send({ message: payload, headers: { 'x-firefly-model': selectedModelId } }).catch(() => {
            isBusyRef.current = false;
            setPendingOptimisticUserTurn(null);
            setValue(message);
            attachmentsRef.current = images;
            setAttachments(images);
        });
    };

    const handleRespond = useCallback(
        (response: { requestId: string; optionId?: string; text?: string }) => {
            setStreamError(null);
            rememberInputResponse(response);
            void send({ inputResponses: [response], headers: { 'x-firefly-model': selectedModelId } });
        },
        [send, selectedModelId],
    );

    const handleShareMessage = useCallback(() => {
        setToast({ type: 'info', message: t`Share is coming soon.` });
    }, [t]);

    const handleReloadMessage = useCallback(() => {
        setToast({ type: 'info', message: t`Reload is coming soon.` });
    }, [t]);

    const handleSendFollowup = useCallback(
        (text: string) => {
            if (isBusyRef.current) return;
            isBusyRef.current = true;
            setToast(null);
            setStreamError(null);
            void send({ message: text, headers: { 'x-firefly-model': selectedModelId } }).catch(() => {
                isBusyRef.current = false;
            });
        },
        [send, selectedModelId],
    );

    const handleAttach = useCallback(() => {
        fileInputRef.current?.click();
    }, []);

    const handleSelectModel = (modelId: ChatModelId) => {
        setSelectedModelId(modelId);
        setIsModelMenuOpen(false);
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

    const handleCompact = async () => {
        const token = agent.session.continuationToken;
        if (!token) return;

        try {
            await compactSession(token);
            setToast({ type: 'success', message: t`Conversation compacted.` });
        } catch (error) {
            setToast({ type: 'error', message: error instanceof Error ? error.message : t`Compact failed.` });
        }
    };

    const handleClear = async () => {
        const token = agent.session.continuationToken;
        if (!token) return;

        try {
            await clearSession(token);
            setClearedMessageIds(new Set(messages.map((message) => message.id)));
            setIsCommandMenuOpen(false);
            setToast({ type: 'success', message: t`Conversation cleared.` });
        } catch (error) {
            setToast({ type: 'error', message: error instanceof Error ? error.message : t`Clear failed.` });
        }
    };

    const handleReset = async () => {
        const token = agent.session.continuationToken;
        if (!token) {
            handleNewSession();
            return;
        }

        try {
            await resetSession(token);
            handleNewSession();
        } catch (error) {
            setToast({ type: 'error', message: error instanceof Error ? error.message : t`Reset failed.` });
        }
    };

    const handleStop = () => {
        if (lastMessage?.role === 'assistant' && lastMessage.metadata?.status === 'streaming') {
            setReleasedStreamingMessageId(lastMessage.id);
        }
        const liveSessionId = agent.session.sessionId;
        if (!liveSessionId) {
            agent.stop();
            return;
        }

        // Keep the local stream open so `turn.cancelled` can settle the in-flight
        // assistant message. `agent.stop()` only aborts the client reader.
        void cancelSession(liveSessionId).catch((error) => {
            agent.stop();
            setToast({ type: 'error', message: error instanceof Error ? error.message : t`Cancel failed.` });
        });
    };

    const handleSelectCommand = (name: string) => {
        setValue('');
        setIsCommandMenuOpen(false);
        if (name === 'clear') void handleClear();
        else if (name === 'compact') void handleCompact();
        else if (name === 'reset') void handleReset();
        textareaRef.current?.focus();
    };

    const composer = (
        <div className="w-full max-w-2xl">
            <div
                className={classNames(
                    'relative flex w-full flex-col gap-3 rounded-3xl border p-5',
                    isDraggingOver ? 'border-main' : 'border-secondaryLine',
                )}
                onDragEnter={(event) => {
                    if (!Array.from(event.dataTransfer.types).includes('Files')) return;
                    event.preventDefault();
                    setIsDraggingOver(true);
                }}
                onDragOver={(event) => {
                    if (!Array.from(event.dataTransfer.types).includes('Files')) return;
                    event.preventDefault();
                    setIsDraggingOver(true);
                }}
                onDragLeave={(event) => {
                    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
                    setIsDraggingOver(false);
                }}
                onDrop={(event) => {
                    event.preventDefault();
                    setIsDraggingOver(false);
                    void handleAddFiles(filesFromDataTransfer(event.dataTransfer));
                }}
            >
                <div
                    aria-hidden
                    className={classNames(
                        'pointer-events-none absolute inset-0 rounded-3xl bg-lightBg transition-opacity duration-500 ease-out motion-reduce:transition-none',
                        hasMessages ? 'opacity-100' : 'opacity-0',
                    )}
                />
                <input
                    ref={fileInputRef}
                    type="file"
                    accept={CHAT_IMAGE_ACCEPT}
                    multiple
                    className="hidden"
                    aria-label={t`Attach images`}
                    onChange={(event) => {
                        const files = Array.from(event.target.files ?? []);
                        event.target.value = '';
                        void handleAddFiles(files);
                    }}
                />
                {toast ? (
                    <div className="absolute inset-x-0 bottom-full z-20 mb-2">
                        <ChatToast
                            type={toast.type}
                            message={toast.message}
                            dismissLabel={t`Dismiss`}
                            onClose={() => setToast(null)}
                        />
                    </div>
                ) : null}
                {showCommandMenu ? (
                    <ChatCommandMenu
                        ref={commandMenuRef}
                        heading={t`Commands`}
                        commands={visibleCommands}
                        highlightedIndex={highlightedCommandIndex}
                        onHover={setHighlightedCommandIndex}
                        onSelect={handleSelectCommand}
                    />
                ) : null}

                <ComposerImageStrip attachments={attachments} onRemove={handleRemoveAttachment} />

                <textarea
                    ref={textareaRef}
                    autoFocus
                    rows={1}
                    className="max-h-[200px] min-h-6 w-full resize-none border-0 bg-transparent p-0 text-base leading-6 text-main outline-none placeholder:text-second focus:border-0 focus:outline-none focus:ring-0"
                    placeholder={t`Ask anything`}
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    onPaste={(event) => {
                        const files = filesFromDataTransfer(event.clipboardData).filter((file) =>
                            isAcceptedImageType(file.type),
                        );
                        if (!files.length) return;
                        event.preventDefault();
                        void handleAddFiles(files);
                    }}
                    onCompositionStart={() => {
                        isComposingRef.current = true;
                    }}
                    onCompositionEnd={() => {
                        isComposingRef.current = false;
                    }}
                    onKeyDown={(event) => {
                        if (showCommandMenu) {
                            if (event.key === 'ArrowDown') {
                                event.preventDefault();
                                setHighlightedCommandIndex((current) => (current + 1) % visibleCommands.length);
                                return;
                            }
                            if (event.key === 'ArrowUp') {
                                event.preventDefault();
                                setHighlightedCommandIndex(
                                    (current) => (current - 1 + visibleCommands.length) % visibleCommands.length,
                                );
                                return;
                            }
                            if (event.key === 'Enter' && !event.shiftKey) {
                                event.preventDefault();
                                handleSelectCommand(visibleCommands[highlightedCommandIndex].name);
                                return;
                            }
                            if (event.key === 'Escape') {
                                event.preventDefault();
                                setIsCommandMenuOpen(false);
                                if (commandQuery !== null) setValue('');
                                return;
                            }
                        }

                        if (event.key !== 'Enter' || event.shiftKey) return;
                        if (isComposingRef.current || event.nativeEvent.isComposing) return;
                        event.preventDefault();
                        if (isBusyRef.current) return;
                        handleSend();
                    }}
                />

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Tooltip content={t`Attach`} placement="top">
                            <button
                                type="button"
                                aria-label={t`Attach`}
                                disabled={attachments.length >= MAX_CHAT_IMAGES}
                                className="flex size-8 items-center justify-center rounded-full bg-lightBg hover:bg-line disabled:opacity-40"
                                onClick={handleAttach}
                            >
                                <PaperClipIcon width={16} height={16} className="text-main" />
                            </button>
                        </Tooltip>
                        {showCommandEntry ? (
                            <div ref={commandButtonRef} className="flex items-center">
                                <Tooltip content={t`Commands`} placement="top">
                                    <button
                                        type="button"
                                        aria-label={t`Commands`}
                                        aria-expanded={isCommandMenuOpen}
                                        className="flex size-8 items-center justify-center rounded-full bg-lightBg hover:bg-line"
                                        onClick={() => setIsCommandMenuOpen((current) => !current)}
                                    >
                                        <PlusIcon width={16} height={16} className="text-main" />
                                    </button>
                                </Tooltip>
                            </div>
                        ) : null}
                    </div>

                    <div className="flex items-center gap-2">
                        <div ref={modelButtonRef} className="relative">
                            <button
                                type="button"
                                aria-label={t`Select model`}
                                aria-expanded={isModelMenuOpen}
                                className="flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs text-main hover:bg-line"
                                onClick={() => setIsModelMenuOpen((current) => !current)}
                            >
                                <ChatModelIcon modelId={selectedModelId} width={14} height={14} className="shrink-0" />
                                {selectedModelOption.label}
                                <ChevronDownIcon
                                    width={12}
                                    height={12}
                                    strokeWidth={2.5}
                                    className={classNames('text-second transition-transform', {
                                        'rotate-180': isModelMenuOpen,
                                    })}
                                />
                            </button>
                            {isModelMenuOpen ? (
                                <ChatModelMenu
                                    ref={modelMenuRef}
                                    options={modelMenuOptions}
                                    selectedId={selectedModelId}
                                    onSelect={(id) => {
                                        const parsed = parseChatModelId(id);
                                        if (parsed) handleSelectModel(parsed);
                                    }}
                                />
                            ) : null}
                        </div>

                        {isBusy ? (
                            <Tooltip content={t`Stop`} placement="top">
                                <button
                                    type="button"
                                    aria-label={t`Stop`}
                                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-main text-primaryBottom"
                                    onClick={handleStop}
                                >
                                    <StopIcon width={18} height={18} strokeWidth={2} />
                                </button>
                            </Tooltip>
                        ) : (
                            <Tooltip content={t`Send`} placement="top">
                                <button
                                    type="button"
                                    disabled={!canSend}
                                    aria-label={t`Send`}
                                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-main text-primaryBottom disabled:opacity-40"
                                    onClick={handleSend}
                                >
                                    <ArrowUpIcon width={16} height={16} strokeWidth={2} />
                                </button>
                            </Tooltip>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <>
            <div
                className={classNames('flex size-full min-h-0 flex-col overflow-hidden', {
                    'md:border-r md:border-line': !embedded,
                })}
            >
                <div className="flex items-center justify-end p-4 md:px-6">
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
                        onShare={handleShareMessage}
                        onReload={handleReloadMessage}
                        sessionId={effectiveSessionId}
                        onSendFollowup={isArchived ? undefined : handleSendFollowup}
                        onFollowingChange={setIsFollowingBottom}
                        className="min-h-0 flex-1 px-4 pb-4 md:px-6"
                    />
                ) : null}

                <div
                    className={classNames({
                        'relative flex w-full justify-center px-4 pb-4 md:px-6': hasMessages,
                        // Sit slightly above geometric center — true centering reads as too low.
                        'flex flex-1 flex-col items-center justify-center gap-6 px-4 pb-24': !hasMessages,
                    })}
                >
                    {hasMessages ? (
                        !isArchived && !isFollowingBottom ? (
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
                            <SparklesIcon width={32} height={32} strokeWidth={1} />
                            <span className="text-2xl">
                                <Trans>Web3, answered.</Trans>
                            </span>
                        </div>
                    )}
                    {hasMessages && isArchived ? (
                        <div className="flex w-full max-w-2xl flex-col items-center gap-2 rounded-3xl border border-secondaryLine bg-lightBg px-5 py-6 text-center">
                            <ArchiveBoxIcon width={20} height={20} className="text-second" />
                            <p className="text-sm text-second">
                                <Trans>This conversation is archived.</Trans>
                            </p>
                        </div>
                    ) : (
                        composer
                    )}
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
