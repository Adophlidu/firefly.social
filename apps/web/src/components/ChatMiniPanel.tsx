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
import type { DockLauncherPlacement, DockPlacement } from '#/helpers/resolveDockLayout.js';
import { useBridgeFrameRef } from '#/hooks/useBridgeFrameRef.js';
import { refreshAiQuota } from '#/hooks/useChatAccess.js';
import { useChatFrameAiQuota } from '#/hooks/useChatFrameAiQuota.js';
import { useChatHandoffCover } from '#/hooks/useChatHandoffCover.js';
import { invalidateBookmarkedChatSessions, invalidateChatSessions } from '#/hooks/useChatSessions.js';
import { captureChatEntryClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';
import { useChatPageContextStore } from '#/store/useChatPageContextStore.js';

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

/** Where the full chat continues the window's conversation. */
function resolveFullChatPath(sessionId: string | null) {
    return sessionId ? `/chat/${encodeURIComponent(sessionId)}` : '/chat';
}

interface ChatMiniPanelProps {
    /** Dock slot; only a panel is visible, a launcher or hidden placement keeps the frame mounted. */
    placement: DockPlacement;
    /** Where the launcher that opened the window stood; see `DockPanel`. */
    initialLauncherPlacement?: DockLauncherPlacement | null;
    onMinimize: () => void;
    /** The launcher was clicked. */
    onRestore: () => void;
    /** The window navigated to the full chat, which takes over; called right after the navigation starts. */
    onOpenFullChat: () => void;
    /** The window is mounted (its chunk loaded), so a stand-in launcher can step aside. */
    onMounted?: () => void;
}

/**
 * Docked Firefly AI window: the dock's shared chrome (`DockPanel`) around the chat app in its
 * compact `mini=1` mode, embedded same-origin through the `/chat-iframe` rewrite.
 *
 * It is a lighter sibling of the full page's `ChatEmbed` on the same message contract
 * (`helpers/chatBridgeMessage.ts`), with two deliberate differences:
 *
 * - It never touches the address bar or `window.history`: the window floats over whatever page
 *   the user is on. It only remembers the thread id the frame reports, so "Open full chat"
 *   continues the same conversation at `/chat/<id>`.
 * - Whatever needs more room than the window has (media viewer, file preview, artifacts,
 *   history) opens the full chat at that thread instead.
 *
 * The frame always starts as a blank chat and takes the "Ask Firefly AI" handoff on its one-time
 * `compose-ready`. A handoff arriving after that starts a fresh chat by remounting the frame, as
 * `ChatEmbed` does. Minimizing, or being turned into a launcher or hidden by the dock layout,
 * keeps the frame mounted, so a reply keeps streaming: the launcher shows a spinner meanwhile, then
 * a red dot until the window is shown again.
 * The blank chat leads its starter prompts with the page's entity: the frame asks for it with
 * `request-page-context`, and the window pushes it again whenever the page changes it
 * (`useChatPageContextStore`).
 * There is no Close button: the dock's Firefly AI launcher is always there to come back to, and
 * only the host tears the window down (see `ChatMiniPanelHost`), which unmounts the frame.
 */
export const ChatMiniPanel = memo(function ChatMiniPanel({
    placement,
    initialLauncherPlacement,
    onMinimize,
    onRestore,
    onOpenFullChat,
    onMounted,
}: ChatMiniPanelProps) {
    const router = useRouter();
    // The message listener below subscribes once; it reads the latest props through refs.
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
    // The blank chat stays hidden until it has taken an "Ask Firefly AI" handoff.
    const { isCovered: isHandoffCovered, release: releaseHandoffCover } = useChatHandoffCover(iframeKey);
    // The frame that already sent its one-time `compose-ready`; a later handoff needs a fresh one.
    const composeReadyIframeKeyRef = useRef<string | null>(null);
    // State for the title bar, mirrored into a ref for the once-subscribed listener.
    const [sessionId, setSessionId] = useState<string | null>(null);
    const sessionIdRef = useRef(sessionId);
    sessionIdRef.current = sessionId;
    const [isStreaming, setIsStreaming] = useState(false);
    // The frame reports streaming transitions; a `false` with no `true` before it is no finished turn.
    const isStreamingRef = useRef(isStreaming);
    isStreamingRef.current = isStreaming;
    // Kept through the drawer's exit transition so the list doesn't empty mid-slide.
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

    // A turn that ended while the window was a launcher or hidden; seen once the window is back.
    const [hasUnreadReply, setHasUnreadReply] = useState(false);
    if (isVisible && hasUnreadReply) setHasUnreadReply(false);

    // The frame is same-origin, so its page loads on this main thread: loading it during the
    // window's slide-in drops frames. It starts once the slide is over (the spinner shows
    // meanwhile), or right away when the window mounts as a launcher or hidden.
    const [canLoadFrame, setCanLoadFrame] = useState(!isVisible);
    useEffect(() => {
        const timer = setTimeout(() => setCanLoadFrame(true), FRAME_LOAD_FALLBACK_MS);
        return () => clearTimeout(timer);
    }, []);

    const onMountedRef = useRef(onMounted);
    useEffect(() => {
        onMountedRef.current?.();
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

    // The composer takes focus only after the user asked for the window (mounting means an open,
    // then the launcher, a handoff, New chat), never because the layout showed it again (e.g. the
    // wallet closing), which would pull focus away from what the user is typing on the page.
    const pendingFocusRef = useRef(true);
    const frameLoadedRef = useRef(false);
    const [focusRequest, setFocusRequest] = useState(0);
    const requestFocus = () => {
        pendingFocusRef.current = true;
        setFocusRequest((request) => request + 1);
    };

    useEffect(() => {
        if (!pendingFocusRef.current) return;
        // Not shown as a panel right after the request: a later layout change must not focus it.
        if (!isVisible) {
            pendingFocusRef.current = false;
            return;
        }
        // A frame still loading takes it on load.
        if (!frameLoadedRef.current) return;
        pendingFocusRef.current = false;
        focusComposer();
    }, [focusRequest, isVisible]);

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
            // Same checks as ChatEmbed: only the same-origin /chat-iframe rewrite, and only the
            // current frame — a remounted frame's predecessor can still have messages in flight.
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
                    // agent_turn_complete: force-refresh host cache and tell the iframe to do the same.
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
                    // The refetched value is pushed by useChatFrameAiQuota once it lands.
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
                    // The kind tells a Firefly profile's wallet card from a wallet page's, and names
                    // the user's own profile, which sends no card.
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
                    // A /chat route: the host closes the window once the page changes.
                    routerRef.current.push(buildChatSettingsPath(toChatSettingsOpenSection(data.section)));
                    return;
                default:
                    // fullscreen, incognito, session-action and the media viewer sync messages
                    // belong to the full page; the compact frame has no use for them.
                    return;
            }
        };
        window.addEventListener('message', listener);
        return () => window.removeEventListener('message', listener);
    }, [postAiQuota, postAiQuotaInvalidate, releaseHandoffCover]);

    // Another "Ask Firefly AI" pick while the window is open or minimized. A frame still loading
    // takes it on its own `compose-ready`; one that already sent it would never hear about it.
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

    // The page's entity or its card changed (navigation, a page without one): refresh the blank chat's prompts.
    // A route change unregisters the old page and registers the new one in the same commit; one
    // push per tick keeps the frame from seeing "no entity" in between.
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
                placement={placement}
                initialLauncherPlacement={initialLauncherPlacement}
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
                launcherContent={<FireflyAiIcon width={24} height={24} />}
                launcherBadge={
                    isStreaming ? (
                        // LoadingIcon names itself "Loading"; the wrapper says what is in progress.
                        <span
                            role="status"
                            aria-label={t`Replying…`}
                            className="flex rounded-full bg-lightBottom p-0.5 text-second shadow dark:bg-darkBottom"
                        >
                            <LoadingIcon size="sm" aria-hidden />
                        </span>
                    ) : hasUnreadReply ? (
                        <span
                            role="status"
                            aria-label={t`New reply`}
                            className="m-0.5 size-2.5 rounded-full bg-danger ring-2 ring-lightBottom dark:ring-darkBottom"
                        />
                    ) : null
                }
                onMinimize={onMinimize}
                onShown={() => setCanLoadFrame(true)}
                onRestore={() => {
                    requestFocus();
                    onRestore();
                }}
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
                                // Move keyboard focus into the frame so the composer takes it, when
                                // the user asked for the window and it is still in sight.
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
