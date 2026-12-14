'use client';

import { useRouter } from '@bprogress/next';
import { EditSquareIcon } from '@dimensiondev/icons/EditSquareIcon';
import { FireflyAiIcon } from '@dimensiondev/icons/FireflyAiIcon';
import { MaximizeIcon } from '@dimensiondev/icons/MaximizeIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { type MessageSource, parseMessageSources } from '@dimensiondev/ui/messageSources';
import { MessageSourcesPanel } from '@dimensiondev/ui/MessageSourcesPanel';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import { ChatCredentialsModal } from '#/components/ChatCredentialsModal.js';
import { DockPanel } from '#/components/DockPanel.js';
import { openChatImagePreview } from '#/controllers/openChatImagePreview.js';
import { buildChatPageContextMessage, toChatPagePromptIndex } from '#/helpers/buildChatPageContextMessage.js';
import { isChatBridgeMessage, toChatSettingsOpenSection } from '#/helpers/chatBridgeMessage.js';
import { buildChatSettingsPath } from '#/helpers/chatSettingsSection.js';
import { getAskChatPresets } from '#/helpers/getAskChatPresets.js';
import type { DockPlacement } from '#/helpers/resolveDockLayout.js';
import { useBridgeFrameRef } from '#/hooks/useBridgeFrameRef.js';
import { refreshAiQuota } from '#/hooks/useChatAccess.js';
import { useChatFrameAiQuota } from '#/hooks/useChatFrameAiQuota.js';
import { useChatHandoffCover } from '#/hooks/useChatHandoffCover.js';
import { invalidateBookmarkedChatSessions, invalidateChatSessions } from '#/hooks/useChatSessions.js';
import { useIframeFocusTracker } from '#/hooks/useIframeFocusTracker.js';
import { captureChatEntryClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';
import { useChatPageContextStore } from '#/store/useChatPageContextStore.js';
import { useDockStore } from '#/store/useDockStore.js';

/** The chat app's compact mode: no history, settings, artifacts, share, incognito or fullscreen. */
const MINI_CHAT_IFRAME_SRC = '/chat-iframe?embedded=1&mini=1';

/** Loads the frame anyway when the window's expand never reports its end (e.g. a background tab). */
const FRAME_LOAD_FALLBACK_MS = 1000;

/** Frame requests the window has no room for; the full chat at the same thread handles them. */
const FULL_CHAT_REQUESTS = new Set<string>([
    'open-media-viewer',
    'open-file-preview',
    'open-artifacts',
    'open-artifact-picker',
    'open-history',
]);

function resolveFullChatPath(sessionId: string | null) {
    return sessionId ? `/chat/${encodeURIComponent(sessionId)}` : '/chat';
}

interface ChatMiniPanelProps {
    /** Dock placement; only `panel` is visible, `minimized`/`hidden` keeps the frame mounted. */
    placement: DockPlacement;
    onMinimize: () => void;
    /** The window navigated to the full chat, which takes over; called right after navigation starts. */
    onOpenFullChat: () => void;
}

/**
 * Docked Firefly AI window: shared `DockPanel` chrome around the chat app in its compact `mini=1`
 * mode, embedded same-origin through the `/chat-iframe` rewrite.
 *
 * Minimizing keeps the iframe mounted so a reply keeps streaming; live streaming and unread-reply
 * status is published to `useDockStore.chatBadge` for the unified Floating Dock icon.
 */
export const ChatMiniPanel = memo(function ChatMiniPanel({
    placement,
    onMinimize,
    onOpenFullChat,
}: ChatMiniPanelProps) {
    const router = useRouter();
    const routerRef = useRef(router);
    routerRef.current = router;
    const onOpenFullChatRef = useRef(onOpenFullChat);
    onOpenFullChatRef.current = onOpenFullChat;

    const iframeRef = useRef<HTMLIFrameElement>(null);
    const bridgeFrameRef = useBridgeFrameRef('chat', iframeRef);
    const [frameNonce, setFrameNonce] = useState(0);
    const iframeKey = `mini-${frameNonce}`;
    const iframeKeyRef = useRef(iframeKey);
    iframeKeyRef.current = iframeKey;
    const [loadedIframeKey, setLoadedIframeKey] = useState<string | null>(null);
    const { isCovered: isHandoffCovered, release: releaseHandoffCover } = useChatHandoffCover(iframeKey);
    const composeReadyIframeKeyRef = useRef<string | null>(null);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const sessionIdRef = useRef(sessionId);
    sessionIdRef.current = sessionId;
    const [isStreaming, setIsStreaming] = useState(false);
    const isStreamingRef = useRef(isStreaming);
    isStreamingRef.current = isStreaming;
    const [sourcesDrawer, setSourcesDrawer] = useState<{ open: boolean; sources: MessageSource[] }>({
        open: false,
        sources: [],
    });
    const [credentialsModal, setCredentialsModal] = useState<{
        open: boolean;
        provider?: string;
        resumeCallback?: string;
    }>({ open: false });

    const isVisible = placement.type === 'panel';
    useIframeFocusTracker('chat', iframeRef, isVisible);

    // A turn that ended while the window was minimized or hidden; cleared once shown again.
    const [hasUnreadReply, setHasUnreadReply] = useState(false);
    if (isVisible && hasUnreadReply) setHasUnreadReply(false);

    useEffect(() => {
        useDockStore.getState().setChatBadge({ isStreaming, hasUnreadReply });
    }, [hasUnreadReply, isStreaming]);

    useEffect(
        () => () => {
            useDockStore.getState().setChatBadge({ isStreaming: false, hasUnreadReply: false });
        },
        [],
    );

    // Defer loading the same-origin frame until expand completes so the transition stays smooth.
    const [canLoadFrame, setCanLoadFrame] = useState(!isVisible);
    useEffect(() => {
        const timer = setTimeout(() => setCanLoadFrame(true), FRAME_LOAD_FALLBACK_MS);
        return () => clearTimeout(timer);
    }, []);

    const isVisibleRef = useRef(isVisible);
    isVisibleRef.current = isVisible;

    const { postAiQuota, postAiQuotaInvalidate } = useChatFrameAiQuota(iframeRef);

    const postPageContext = () => {
        const context = useChatPageContextStore.getState().context;
        iframeRef.current?.contentWindow?.postMessage(buildChatPageContextMessage(context), window.location.origin);
    };
    const postPageContextRef = useRef(postPageContext);
    postPageContextRef.current = postPageContext;

    const focusComposer = () => {
        const frame = iframeRef.current;
        if (!frame) return;
        frame.focus();
        frame.contentWindow?.postMessage({ source: 'firefly-web', type: 'focus-composer' }, window.location.origin);
    };

    // Focus the composer on initial mount, new chat, handoff, or when restored from minimized.
    const pendingFocusRef = useRef(true);
    const frameLoadedRef = useRef(false);
    const prevPlacementTypeRef = useRef(placement.type);
    const [focusRequest, setFocusRequest] = useState(0);
    const requestFocus = () => {
        pendingFocusRef.current = true;
        setFocusRequest((request) => request + 1);
    };

    useEffect(() => {
        const prevType = prevPlacementTypeRef.current;
        prevPlacementTypeRef.current = placement.type;
        if (prevType === 'minimized' && placement.type === 'panel') {
            pendingFocusRef.current = true;
        }
        if (!pendingFocusRef.current) return;
        if (!isVisible) {
            pendingFocusRef.current = false;
            return;
        }
        if (!frameLoadedRef.current) return;
        pendingFocusRef.current = false;
        focusComposer();
    }, [focusRequest, isVisible, placement.type]);

    const startNewChat = () => {
        setSessionId(null);
        sessionIdRef.current = null;
        composeReadyIframeKeyRef.current = null;
        frameLoadedRef.current = false;
        setIsStreaming(false);
        isStreamingRef.current = false;
        setHasUnreadReply(false);
        setFrameNonce((nonce) => nonce + 1);
        requestFocus();
    };

    const openFullChat = () => {
        routerRef.current.push(resolveFullChatPath(sessionIdRef.current));
        onOpenFullChatRef.current();
    };
    const openFullChatRef = useRef(openFullChat);
    openFullChatRef.current = openFullChat;

    useEffect(() => {
        const listener = (event: MessageEvent) => {
            if (event.origin !== window.location.origin) return;
            if (event.source !== iframeRef.current?.contentWindow) return;
            if (!isChatBridgeMessage(event.data)) return;
            const { data } = event;

            if (FULL_CHAT_REQUESTS.has(data.type)) {
                openFullChatRef.current();
                return;
            }

            switch (data.type) {
                // A full-screen modal fits over any page, so the window opens it itself.
                case 'open-image-preview':
                    openChatImagePreview(data.images, data.index);
                    return;
                case 'painted':
                    setLoadedIframeKey(iframeKeyRef.current);
                    return;
                case 'compose-ready': {
                    composeReadyIframeKeyRef.current = iframeKeyRef.current;
                    const handoff = useChatHandoffStore.getState().take();
                    if (!handoff) {
                        releaseHandoffCover();
                        return;
                    }
                    iframeRef.current?.contentWindow?.postMessage(
                        { source: 'firefly-web', type: 'compose', ...handoff },
                        window.location.origin,
                    );
                    return;
                }
                case 'compose-applied':
                    releaseHandoffCover();
                    return;
                case 'session':
                    if (!data.sessionId || data.sessionId === sessionIdRef.current) return;
                    sessionIdRef.current = data.sessionId;
                    setSessionId(data.sessionId);
                    invalidateChatSessions();
                    return;
                case 'new-chat':
                    sessionIdRef.current = null;
                    setSessionId(null);
                    isStreamingRef.current = false;
                    setIsStreaming(false);
                    setHasUnreadReply(false);
                    invalidateChatSessions();
                    return;
                case 'streaming': {
                    const streaming = data.streaming === true;
                    if (streaming === isStreamingRef.current) return;
                    isStreamingRef.current = streaming;
                    setIsStreaming(streaming);
                    if (!streaming) {
                        if (!isVisibleRef.current) setHasUnreadReply(true);
                        refreshAiQuota({ force: true });
                        postAiQuotaInvalidate();
                    }
                    return;
                }
                case 'session-bookmarked':
                    invalidateBookmarkedChatSessions();
                    return;
                case 'sessions-changed':
                    invalidateChatSessions();
                    invalidateBookmarkedChatSessions();
                    return;
                case 'request-ai-quota':
                    if (data.refresh === 'force') refreshAiQuota({ force: true });
                    else if (data.refresh === true) refreshAiQuota();
                    postAiQuota();
                    return;
                case 'request-page-context':
                    postPageContextRef.current();
                    return;
                case 'page-prompt-selected': {
                    const index = toChatPagePromptIndex(data.index);
                    const context = useChatPageContextStore.getState().context;
                    if (index === null || !context) return;
                    if (index >= getAskChatPresets(context.kind).length) return;
                    let toolName: string;
                    try {
                        toolName = context.getTool?.().name ?? 'none';
                    } catch {
                        return;
                    }

                    captureChatEntryClickEvent(toolName, `starter:${context.kind}:${index}`);
                    return;
                }
                case 'open-sources': {
                    const sources = parseMessageSources(data.sources);
                    if (sources.length) setSourcesDrawer({ open: true, sources });
                    return;
                }
                case 'open-credentials':
                    setCredentialsModal({ open: true, provider: data.provider, resumeCallback: data.resumeCallback });
                    return;
                case 'open-settings':
                    routerRef.current.push(buildChatSettingsPath(toChatSettingsOpenSection(data.section)));
                    return;
                default:
                    return;
            }
        };
        window.addEventListener('message', listener);
        return () => window.removeEventListener('message', listener);
    }, [postAiQuota, postAiQuotaInvalidate, releaseHandoffCover]);

    useEffect(
        () =>
            useChatHandoffStore.subscribe((state, prevState) => {
                if (!state.handoff || state.handoff === prevState.handoff) return;
                if (composeReadyIframeKeyRef.current !== iframeKeyRef.current) {
                    requestFocus();
                    return;
                }
                startNewChat();
            }),
        [],
    );

    useEffect(() => {
        let scheduled = false;
        let disposed = false;
        const unsubscribe = useChatPageContextStore.subscribe((state, prevState) => {
            if (state.context === prevState.context && state.revision === prevState.revision) return;
            if (scheduled) return;
            scheduled = true;
            queueMicrotask(() => {
                scheduled = false;
                if (!disposed) postPageContextRef.current();
            });
        });
        return () => {
            disposed = true;
            unsubscribe();
        };
    }, []);

    return (
        <>
            <DockPanel
                panelId="chat"
                placement={placement}
                label={t`Firefly AI`}
                icon={<FireflyAiIcon width={20} height={20} className="mr-2" />}
                title={<Trans>Firefly AI</Trans>}
                actions={
                    <>
                        <IconButton
                            icon={EditSquareIcon}
                            label={t`New chat`}
                            size="md"
                            shape="circle"
                            onClick={startNewChat}
                        />
                        <IconButton
                            icon={MaximizeIcon}
                            label={t`Open full chat`}
                            size="md"
                            shape="circle"
                            // A first turn still streaming has no thread to continue yet, and the
                            // blank full chat would unmount this frame mid-reply.
                            disabled={isStreaming ? sessionId === null : false}
                            onClick={openFullChat}
                        />
                    </>
                }
                onMinimize={onMinimize}
                onShown={() => setCanLoadFrame(true)}
            >
                <div className="relative min-h-0 flex-1">
                    {canLoadFrame ? (
                        <iframe
                            key={iframeKey}
                            ref={bridgeFrameRef}
                            title="Firefly Chat"
                            src={MINI_CHAT_IFRAME_SRC}
                            tabIndex={isVisible ? 0 : -1}
                            className={cn(
                                'chat-embed-frame size-full border-0 bg-transparent',
                                isHandoffCovered ? 'opacity-0' : undefined,
                            )}
                            onLoad={() => {
                                setLoadedIframeKey(iframeKey);
                                frameLoadedRef.current = true;
                                if (!pendingFocusRef.current) return;
                                pendingFocusRef.current = false;
                                if (isVisibleRef.current) focusComposer();
                            }}
                        />
                    ) : null}
                    {loadedIframeKey === iframeKey && !isHandoffCovered ? null : (
                        <div
                            role="status"
                            aria-busy
                            className="pointer-events-none absolute inset-0 flex items-center justify-center"
                        >
                            <LoadingIcon size="lg" className="text-second" />
                        </div>
                    )}
                </div>
            </DockPanel>

            <MessageSourcesPanel
                open={sourcesDrawer.open}
                sources={sourcesDrawer.sources}
                title={t`Sources`}
                closeLabel={t`Close`}
                onClose={() => setSourcesDrawer((current) => ({ ...current, open: false }))}
                onExited={() => setSourcesDrawer({ open: false, sources: [] })}
            />

            <ChatCredentialsModal
                open={credentialsModal.open}
                provider={credentialsModal.provider}
                resumeCallback={credentialsModal.resumeCallback}
                onClose={() => setCredentialsModal((current) => ({ ...current, open: false }))}
            />
        </>
    );
});
