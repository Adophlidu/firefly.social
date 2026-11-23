'use client';

import { useRouter } from '@bprogress/next';
import { isAllowedChatFileUrl, isChatFilePreviewKind } from '@dimensiondev/ui/chatFilePreview';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { type MessageSource, parseMessageSources } from '@dimensiondev/ui/messageSources';
import { MessageSourcesPanel } from '@dimensiondev/ui/MessageSourcesPanel';
import { isAllowedSandboxPreviewUrl } from '@dimensiondev/ui/sandboxPreview';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { ChatArtifactPickerModal } from '#/components/ChatArtifactPickerModal.js';
import { ChatCredentialsModal } from '#/components/ChatCredentialsModal.js';
import { ChatHistoryDrawer } from '#/components/ChatHistoryDrawer.js';
import { ChatSettingsModal } from '#/components/ChatSettingsModal.js';
import type { ChatSettingsSection } from '#/components/ChatSettingsPage.js';
import { MediaViewerPanel } from '#/components/MediaViewerPanel.js';
import { resolveAiQuotaUsage } from '#/helpers/aiQuota.js';
import { returnSessionId } from '#/helpers/chatReturnSessionId.js';
import { useBridgeFrameRef } from '#/hooks/useBridgeFrameRef.js';
import { AI_QUOTA_INVALIDATE_EVENT, refreshAiQuota, useAiQuota } from '#/hooks/useChatAccess.js';
import { useChatSessionActions } from '#/hooks/useChatSessionActions.js';
import { invalidateBookmarkedChatSessions, invalidateChatSessions } from '#/hooks/useChatSessions.js';
import { useChatFullscreenStore } from '#/store/useChatFullscreenStore.js';
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';
import { useMediaViewerStore } from '#/store/useMediaViewerStore.js';

function replaceChatUrl(path: string) {
    window.history.replaceState(null, '', path);
    // replaceState does not notify Next; AmbientBackground keys off this event.
    window.dispatchEvent(new Event('firefly-chat-url'));
}

function pushChatUrl(path: string) {
    window.history.pushState(null, '', path);
    window.dispatchEvent(new Event('firefly-chat-url'));
}

function postFullscreen(frame: Window | null | undefined) {
    frame?.postMessage(
        { source: 'firefly-web', type: 'fullscreen', enabled: useChatFullscreenStore.getState().isFullscreen },
        window.location.origin,
    );
}

function hasIncognitoParam() {
    return new URLSearchParams(window.location.search).has('incognito');
}

/** The thread id in a `/chat/:id` address, `null` for `/chat`, `undefined` for anything else (`/chat/artifacts`, `/chat/recents` too). */
function chatSessionIdFromPathname(pathname: string): string | null | undefined {
    const match = /\/chat(?:\/([^/]+))?\/?$/.exec(pathname);
    if (!match || match[1] === 'artifacts' || match[1] === 'recents') return undefined;
    return match[1] ? decodeURIComponent(match[1]) : null;
}

// Message contract with the chat iframe (apps/chat's src/lib/iframeBridge.ts:
// requestHostSessionSync / requestHostBookmarkSync / requestHostSessionsChanged / requestHostSessionAction / requestHostNewChat / requestHostOpenHistory /
// requestHostOpenSources /
// requestHostStreamingStatus / requestHostOpenMediaViewer /
// requestHostSyncMediaViewerEntries / requestHostRefreshMediaViewer /
// requestHostCloseMediaViewer / requestHostOpenCredentials / requestHostOpenSettings /
// requestHostAiQuota / requestHostComposeReady / requestHostSessionSwitchReady /
// requestHostOpenArtifacts / requestHostOpenArtifactPicker / requestHostOpenChat / requestHostIncognito /
// requestHostFullscreen / inbound fullscreen /
// the layout's inline `painted` script / inbound focus-composer / inbound
// session-archived / inbound session-renamed / inbound compose / inbound attach-artifact / inbound open-session
// / outbound reset-chat / outbound ai-quota). Not part of
// @dimensiondev/iframe-bridge: that package's request/response RPC is shared
// by every iframe host, including the wallet, which has no stake in this —
// these are fire-and-forget signals specific to this one wrapper.
interface ChatBridgeMessage {
    source: 'firefly-chat';
    type:
        | 'session'
        | 'session-bookmarked'
        | 'sessions-changed'
        | 'session-action'
        | 'new-chat'
        | 'incognito'
        | 'fullscreen'
        | 'open-artifacts'
        | 'open-artifact-picker'
        | 'open-chat'
        | 'open-history'
        | 'open-sources'
        | 'open-credentials'
        | 'open-settings'
        | 'request-ai-quota'
        | 'compose-ready'
        | 'painted'
        | 'session-switch-ready'
        | 'streaming'
        | 'open-media-viewer'
        | 'open-file-preview'
        | 'close-media-viewer'
        | 'refresh-media-viewer'
        | 'sync-media-viewer-entries';
    sessionId?: string;
    /** session-action: what the thread title menu asked for; validated, never trusted as a type. */
    action?: unknown;
    /** incognito, fullscreen: the frame entered (`true`) or left it. */
    enabled?: boolean;
    streaming?: boolean;
    url?: string;
    title?: string;
    entries?: Array<{ url: string; title?: string }>;
    /** open-sources: the reply's links; re-validated, never trusted as-is. */
    sources?: unknown;
    /** open-media-viewer: render the copy saved in this browser instead of the stopped sandbox. */
    offline?: unknown;
    /** open-file-preview: how to render the attachment; validated, never trusted as a type. */
    kind?: unknown;
    /** open-credentials: the bind card's provider id and one-time resume callback. */
    provider?: string;
    resumeCallback?: string;
    /** open-settings: `usage` opens the Usage section; `redeem` opens Usage on Redeem. */
    section?: unknown;
    /** request-ai-quota: `true` soft-refetch; `'force'` bypasses the client TTL. */
    refresh?: boolean | 'force';
    /** open-chat: a library file to attach to the new chat's composer; validated by the iframe. */
    artifact?: unknown;
}

function artifactsPagePath(fromSessionId: string | null) {
    return fromSessionId ? `/chat/artifacts?from=${encodeURIComponent(fromSessionId)}` : '/chat/artifacts';
}

function isChatBridgeMessage(data: unknown): data is ChatBridgeMessage {
    return typeof data === 'object' && data !== null && (data as { source?: unknown }).source === 'firefly-chat';
}

// The media viewer frames whatever URL the chat iframe names, and that URL comes out of the
// agent's tool output; only the sandbox preview hosts the chat proxy itself serves are framed.
function asMediaViewerEntries(value: unknown): Array<{ url: string; title: string }> {
    if (!Array.isArray(value)) return [];
    const entries: Array<{ url: string; title: string }> = [];
    for (const item of value) {
        if (typeof item !== 'object' || item === null) continue;
        const url = (item as { url?: unknown }).url;
        if (typeof url !== 'string' || !isAllowedSandboxPreviewUrl(url)) continue;
        const title = (item as { title?: unknown }).title;
        entries.push({ url, title: typeof title === 'string' && title.trim() !== '' ? title : url });
    }

    return entries;
}

interface ChatEmbedProps {
    sessionId?: string;
    /** Public share snapshot — iframe loads `/chat-iframe/share/:id`, no history drawer. */
    shareId?: string;
    /** The file library at `/chat/artifacts` instead of a thread. */
    view?: 'artifacts';
}

/**
 * Host wrapper for the standalone chat app. Two things an iframe cannot do
 * for itself, both driven by postMessage from the child:
 *
 * - Session-id URL sync: the browser's address bar is THIS document's URL,
 *   not the iframe's internal one — a refresh reloads this page and hands the
 *   iframe a fresh `src` with no session, discarding whatever thread was open.
 *   Mirroring the active session id here is what makes refresh actually work.
 *   Uses raw `history.replaceState`, never a Next.js router navigation: a
 *   route transition would re-render this tree and reset the iframe's `src`,
 *   reloading the very conversation being preserved.
 *
 * - The history drawer is HOST-initiated (open, select a session, start a
 *   new chat). Picking a thread posts `open-session` to the live iframe and
 *   pushes `/chat/:id` with the raw History API: the child swaps its
 *   `ChatSession` from its cached history (see apps/chat's ChatPage.tsx)
 *   instead of reloading the whole frame. Until the child reports
 *   `session-switch-ready` (or in a cross-origin local dev setup, where it
 *   never can), a real `router.push` re-points the iframe's `src` instead.
 *   Back/Forward over those pushed entries re-posts `open-session`. New chat
 *   still uses `router.push`. The drawer is rendered as a sibling of the
 *   iframe, not inside it, so its `fixed inset-0` covers the real browser viewport instead of being
 *   clipped to the iframe's own box. The host focuses the iframe (and pings
 *   `focus-composer`) on load so a page open / refresh lands in the
 *   composer; after the drawer finishes leaving, it pings again (Headless
 *   UI's dialog trap would otherwise swallow the child's own mount-time
 *   focus).
 *
 * The iframe itself is background-transparent so the site-wide AmbientBackground
 * (painted on LayoutBody, behind this column) shows through. Until the child
 * document's `load` event fires that transparency shows nothing but the bare
 * page background — apps/chat is a separate deployment behind the
 * `/chat-iframe` reverse proxy, so its HTML round-trip is a visible blank —
 * hence the host paints a spinner over the frame. It clears on the child's
 * `painted` message (an inline script at the end of its SSR'd body), since
 * `load` also waits for every JS chunk and font, long after the shell shows;
 * `onLoad` stays as the fallback for cross-origin local dev. It's keyed on
 * `iframeKey`, so a session switch (which remounts the iframe) brings it back
 * without an effect-driven reset.
 *
 * Incognito belongs to the frame, which switches itself in place; the host only
 * mirrors `?incognito`. The frame never
 * asks to mirror an incognito session's id, so the address stays `/chat?incognito`.
 *
 * Fullscreen lifts the frame over the app shell. Incognito does not: it only changes
 * the composer and hides entries that do not apply to a private chat. The lift holds
 * on a blank chat, incognito included, and a thread, a share or the file library
 * puts it back. The host owns the flag so a remounted frame still hears it.
 */
export const ChatEmbed = memo(function ChatEmbed({ sessionId, shareId, view }: ChatEmbedProps) {
    const router = useRouter();
    // The message listener below subscribes once; it reads the router through this ref.
    const routerRef = useRef(router);
    routerRef.current = router;
    const { t } = useLingui();
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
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
    // The section outlives `open` so the modal doesn't switch sections during its leave transition.
    const [settingsModal, setSettingsModal] = useState<{ open: boolean; section?: ChatSettingsSection }>({
        open: false,
    });
    const [isArtifactPickerOpen, setIsArtifactPickerOpen] = useState(false);
    const [streamingSessionId, setStreamingSessionId] = useState<string | null>(null);
    const lastSyncedSessionId = useRef(sessionId);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const bridgeFrameRef = useBridgeFrameRef('chat', iframeRef);
    const pendingComposerFocus = useRef(false);
    const [blankChatNonce, setBlankChatNonce] = useState(0);
    // ChatAccessGate renders this only after its client-side checks, so `window` is there.
    const [isIncognito, setIsIncognito] = useState(() => !sessionId && !shareId && !view && hasIncognitoParam());
    const isIncognitoRef = useRef(isIncognito);
    const isFullscreen = useChatFullscreenStore.use.isFullscreen();
    isIncognitoRef.current = isIncognito;
    const [loadedIframeKey, setLoadedIframeKey] = useState<string | null>(null);
    // The thread the current iframe shows, once it differs from the route's (an in-frame switch or a new chat's id).
    const [frameSession, setFrameSession] = useState<{ iframeKey: string; sessionId: string | null } | null>(null);
    // Set when an iframe's ChatPage listens for `open-session`.
    const switchReadyIframeKeyRef = useRef<string | null>(null);

    const openMediaViewer = useMediaViewerStore.use.open();
    const closeMediaViewer = useMediaViewerStore.use.close();
    const resetMediaViewer = useMediaViewerStore.use.reset();
    const refreshMediaViewer = useMediaViewerStore.use.refresh();
    const setMediaViewerEntries = useMediaViewerStore.use.setEntries();
    const isMediaViewerOpen = useMediaViewerStore.use.isOpen();
    const iframeKey = view ?? (shareId ? `share-${shareId}` : (sessionId ?? `new-${blankChatNonce}`));
    // `?embedded=1` lets the chat SSR its embedded-only chrome (Settings) instead of popping it in after hydration.
    const nextIframeSrc = view
        ? `/chat-iframe/${view}?embedded=1`
        : shareId
          ? `/chat-iframe/share/${shareId}`
          : sessionId
            ? `/chat-iframe/${sessionId}?embedded=1`
            : `/chat-iframe?embedded=1${isIncognito ? '&incognito' : ''}`;
    // Fixed per frame: the frame switches incognito itself, and a new `src` would reload it.
    const iframeSrcRef = useRef({ iframeKey, src: nextIframeSrc });
    if (iframeSrcRef.current.iframeKey !== iframeKey) iframeSrcRef.current = { iframeKey, src: nextIframeSrc };
    const iframeSrc = iframeSrcRef.current.src;
    const isIframeLoaded = loadedIframeKey === iframeKey;
    const iframeKeyRef = useRef(iframeKey);
    iframeKeyRef.current = iframeKey;
    const frameSessionId = frameSession?.iframeKey === iframeKey ? frameSession.sessionId : (sessionId ?? null);
    const frameSessionIdRef = useRef(frameSessionId);
    frameSessionIdRef.current = frameSessionId;

    // Fullscreen covers the shell only on a blank chat. Incognito keeps the sidebar.
    const isLifted = isFullscreen && !shareId && !view && !frameSessionId;
    // No fullscreen control once a thread, share or the library is showing.
    useEffect(() => {
        if (!isFullscreen || isLifted) return;
        useChatFullscreenStore.getState().setFullscreen(false);
    }, [isFullscreen, isLifted]);
    // An effect so a kept-alive /chat, hidden behind another page, gives the sidebar back.
    useLayoutEffect(() => {
        if (!isLifted) return;
        document.documentElement.toggleAttribute('data-chat-lifted', true);
        return () => document.documentElement.removeAttribute('data-chat-lifted');
    }, [isLifted]);

    // Shows `id` in the live iframe instead of reloading it; false when the frame cannot switch yet.
    const openSessionInFrame = (id: string) => {
        const frame = iframeRef.current?.contentWindow;
        if (shareId || !frame || switchReadyIframeKeyRef.current !== iframeKeyRef.current) return false;
        frame.postMessage({ source: 'firefly-web', type: 'open-session', sessionId: id }, window.location.origin);
        if (id !== frameSessionIdRef.current) {
            resetMediaViewer();
            setStreamingSessionId(null);
        }
        lastSyncedSessionId.current = id;
        setFrameSession({ iframeKey: iframeKeyRef.current, sessionId: id });
        return true;
    };
    const openSessionInFrameRef = useRef(openSessionInFrame);
    openSessionInFrameRef.current = openSessionInFrame;

    const openSession = (id: string) => {
        if (openSessionInFrame(id)) {
            if (id !== chatSessionIdFromPathname(window.location.pathname)) pushChatUrl(`/chat/${id}`);
            return;
        }
        lastSyncedSessionId.current = id;
        router.push(`/chat/${id}`);
    };

    // Host mirrors quota into the iframe (instant lock) and can ask it to force-refresh its own client.
    const { data: aiQuota } = useAiQuota();
    const { limitReached, usedPercent } = aiQuota ? resolveAiQuotaUsage(aiQuota) : {};
    const postAiQuota = () => {
        if (limitReached === undefined) return;
        iframeRef.current?.contentWindow?.postMessage(
            { source: 'firefly-web', type: 'ai-quota', limitReached, usedPercent },
            window.location.origin,
        );
    };
    const postAiQuotaInvalidate = () => {
        iframeRef.current?.contentWindow?.postMessage(
            { source: 'firefly-web', type: 'ai-quota-invalidate' },
            window.location.origin,
        );
    };
    const postAiQuotaRef = useRef(postAiQuota);
    postAiQuotaRef.current = postAiQuota;
    const postAiQuotaInvalidateRef = useRef(postAiQuotaInvalidate);
    postAiQuotaInvalidateRef.current = postAiQuotaInvalidate;

    useEffect(() => {
        postAiQuotaRef.current();
    }, [limitReached, usedPercent]);

    // Also re-runs when Next re-shows a kept-alive /chat, whose frame missed any change made elsewhere.
    useEffect(() => {
        postFullscreen(iframeRef.current?.contentWindow);
    }, [isFullscreen]);

    useEffect(() => {
        const listener = () => postAiQuotaInvalidateRef.current();
        window.addEventListener(AI_QUOTA_INVALIDATE_EVENT, listener);
        return () => window.removeEventListener(AI_QUOTA_INVALIDATE_EVENT, listener);
    }, []);

    // pendingComposerFocus is deliberately NOT set here: it exists only to
    // survive the history drawer's close transition (see onExited below), and
    // the 'firefly-chat-reset' listener below fires with the drawer already
    // closed, so there's no transition to key the composer-focus ping off of
    // — the newly (re)mounted iframe focuses its own composer on mount instead.
    const resetToNewChat = () => {
        // No session was ever mirrored, so this looks like a blank /chat.
        // Remounting the iframe would flash and wipe an unsent draft, but the
        // iframe can still be showing a turn whose stream failed before a
        // session id existed. Ask it to drop that local thread; it ignores
        // the ping when the composer is actually empty.
        if (!sessionId && !lastSyncedSessionId.current) {
            iframeRef.current?.contentWindow?.postMessage(
                { source: 'firefly-web', type: 'reset-chat' },
                window.location.origin,
            );
            return;
        }
        lastSyncedSessionId.current = undefined;
        setStreamingSessionId(null);
        // replaceState'd /chat/:id keeps Next on `/chat`, so push is
        // a no-op; bump the iframe key to actually start over.
        if (!sessionId) setBlankChatNonce((n) => n + 1);
        invalidateChatSessions();
        replaceChatUrl('/chat');
        router.push('/chat');
    };
    // Headless UI's focus trap holds focus until an overlay finishes leaving, so the composer can only take it then.
    const focusComposerIfPending = () => {
        if (!pendingComposerFocus.current) return;
        pendingComposerFocus.current = false;
        iframeRef.current?.contentWindow?.postMessage(
            { source: 'firefly-web', type: 'focus-composer' },
            window.location.origin,
        );
    };
    const closeSettingsModal = () => setSettingsModal((current) => ({ ...current, open: false }));
    const resetToNewChatRef = useRef(resetToNewChat);
    resetToNewChatRef.current = resetToNewChat;

    // The open thread stays on screen, marked archived.
    const postSessionArchived = (id: string) => {
        if (id !== frameSessionIdRef.current) return;
        iframeRef.current?.contentWindow?.postMessage(
            { source: 'firefly-web', type: 'session-archived', sessionId: id },
            window.location.origin,
        );
    };
    const sessionActions = useChatSessionActions({
        activeSessionId: frameSessionId,
        onArchive: postSessionArchived,
        onNewChat: resetToNewChat,
    });
    // The message listener below subscribes once; it reads the actions through this ref.
    const sessionActionsRef = useRef(sessionActions);
    sessionActionsRef.current = sessionActions;

    // Only the blank `/chat` page needs this: from a thread, share or library
    // route, the sidebar's Link reaches a different page and remounts the frame.
    const isResettable = !sessionId && !shareId && !view;
    const isResettableRef = useRef(isResettable);
    isResettableRef.current = isResettable;

    useEffect(() => {
        // The sidebar's "Firefly AI" entry lives outside this tree. A thread
        // switched in the frame only rewrites the address, and Next's page stays
        // `/chat`, so a Link to `/chat` would change the address and nothing
        // else. Cancelling the event tells the sidebar this frame reset itself.
        const listener = (event: Event) => {
            if (!isResettableRef.current) return;
            event.preventDefault();
            resetToNewChatRef.current();
        };
        window.addEventListener('firefly-chat-reset', listener);
        return () => window.removeEventListener('firefly-chat-reset', listener);
    }, []);

    useEffect(() => {
        const listener = (event: MessageEvent) => {
            // Only the reverse-proxied /chat-iframe destination (staging/canary/
            // production) is same-origin with this page; a cross-origin local dev
            // setup (different ports) never passes this check, matching every
            // other same-origin-only bridge feature in this app.
            if (event.origin !== window.location.origin) return;
            // A session switch swaps the iframe via its `key`, tearing the old
            // one down — but window.postMessage is delivered asynchronously, so
            // a message queued by the outgoing iframe right before teardown can
            // still arrive here afterward. Without this check that stale message
            // (e.g. the old session's id) gets treated as the latest sync and
            // flips the address bar back, racing with the new session's own sync.
            if (event.source !== iframeRef.current?.contentWindow) return;
            if (!isChatBridgeMessage(event.data)) return;

            if (event.data.type === 'painted') {
                setLoadedIframeKey(iframeKeyRef.current);
                return;
            }
            if (event.data.type === 'session-switch-ready') {
                switchReadyIframeKeyRef.current = iframeKeyRef.current;
                postFullscreen(iframeRef.current?.contentWindow);
                return;
            }
            if (event.data.type === 'compose-ready') {
                // A blank chat is listening: hand over the entity an "Ask
                // Firefly AI" entry picked, once.
                const handoff = useChatHandoffStore.getState().take();
                if (!handoff) return;
                iframeRef.current?.contentWindow?.postMessage(
                    { source: 'firefly-web', type: 'compose', ...handoff },
                    window.location.origin,
                );
                return;
            }
            if (event.data.type === 'open-artifacts') {
                routerRef.current.push(artifactsPagePath(frameSessionIdRef.current));
                return;
            }
            if (event.data.type === 'open-artifact-picker') {
                setIsArtifactPickerOpen(true);
                return;
            }
            if (event.data.type === 'open-chat') {
                const { artifact } = event.data;
                if (typeof artifact === 'object' && artifact !== null) {
                    useChatHandoffStore.getState().set({ artifact: artifact as Record<string, unknown> });
                    routerRef.current.push('/chat');
                    return;
                }
                // Back from the library, not "Ask": return to the thread that opened it.
                const from = returnSessionId(new URLSearchParams(window.location.search).get('from') ?? undefined);
                routerRef.current.push(from ? `/chat/${encodeURIComponent(from)}` : '/chat');
                return;
            }
            if (event.data.type === 'open-history') {
                setIsHistoryOpen(true);
                return;
            }
            if (event.data.type === 'open-sources') {
                const sources = parseMessageSources(event.data.sources);
                if (sources.length) setSourcesDrawer({ open: true, sources });
                return;
            }
            if (event.data.type === 'open-settings') {
                const section =
                    event.data.section === 'usage' || event.data.section === 'redeem' ? event.data.section : undefined;
                // A thread keeps its place under a modal; a blank chat has nothing to lose and gets the page.
                // Incognito always takes the modal: leaving the page would end the chat.
                if (frameSessionIdRef.current || isIncognitoRef.current) setSettingsModal({ open: true, section });
                else routerRef.current.push(section ? `/chat/settings?section=${section}` : '/chat/settings');
                return;
            }
            if (event.data.type === 'request-ai-quota') {
                // The refetched value is pushed by the effect above once it lands.
                if (event.data.refresh === 'force') refreshAiQuota({ force: true });
                else if (event.data.refresh === true) refreshAiQuota();
                postAiQuotaRef.current();
                return;
            }
            if (event.data.type === 'open-credentials') {
                setCredentialsModal({
                    open: true,
                    provider: event.data.provider,
                    resumeCallback: event.data.resumeCallback,
                });
                return;
            }
            if (event.data.type === 'streaming' && event.data.sessionId) {
                const nextId = event.data.sessionId;
                const streaming = event.data.streaming === true;
                setStreamingSessionId((current) => (streaming ? nextId : current === nextId ? null : current));
                // agent_turn_complete: force-refresh host cache and tell the iframe to do the same.
                if (!streaming) {
                    refreshAiQuota({ force: true });
                    postAiQuotaInvalidateRef.current();
                }
                return;
            }
            if (event.data.type === 'open-media-viewer' && event.data.url) {
                if (!isAllowedSandboxPreviewUrl(event.data.url)) return;
                openMediaViewer({
                    url: event.data.url,
                    title: event.data.title,
                    offline: event.data.offline === true,
                });
                return;
            }
            if (event.data.type === 'open-file-preview') {
                const { url, title, kind } = event.data;
                if (typeof url !== 'string' || !isAllowedChatFileUrl(url, window.location.origin)) return;
                if (!isChatFilePreviewKind(kind)) return;
                openMediaViewer({ url, title: typeof title === 'string' && title ? title : undefined, fileKind: kind });
                return;
            }
            if (event.data.type === 'sync-media-viewer-entries') {
                setMediaViewerEntries(asMediaViewerEntries(event.data.entries));
                return;
            }
            if (event.data.type === 'close-media-viewer') {
                closeMediaViewer();
                return;
            }
            if (event.data.type === 'refresh-media-viewer') {
                if (useMediaViewerStore.getState().isOpen) refreshMediaViewer();
                return;
            }
            if (event.data.type === 'session' && event.data.sessionId) {
                if (event.data.sessionId === lastSyncedSessionId.current) return;
                lastSyncedSessionId.current = event.data.sessionId;
                setFrameSession({ iframeKey: iframeKeyRef.current, sessionId: event.data.sessionId });
                invalidateChatSessions();
                replaceChatUrl(`/chat/${event.data.sessionId}`);
                return;
            }
            if (event.data.type === 'session-bookmarked') {
                invalidateBookmarkedChatSessions();
                return;
            }
            if (event.data.type === 'sessions-changed') {
                invalidateChatSessions();
                invalidateBookmarkedChatSessions();
                return;
            }
            if (event.data.type === 'session-action') {
                const { action, sessionId: targetId } = event.data;
                if (!targetId || targetId !== frameSessionIdRef.current) return;
                if (action === 'archive') sessionActionsRef.current.archiveSession(targetId);
                else if (action === 'delete') sessionActionsRef.current.deleteSession(targetId);
                return;
            }
            if (event.data.type === 'incognito') {
                const enabled = event.data.enabled === true;
                lastSyncedSessionId.current = undefined;
                setIsIncognito(enabled);
                setFrameSession({ iframeKey: iframeKeyRef.current, sessionId: null });
                setStreamingSessionId(null);
                replaceChatUrl(enabled ? '/chat?incognito' : '/chat');
                resetMediaViewer();
                return;
            }
            if (event.data.type === 'fullscreen') {
                useChatFullscreenStore.getState().setFullscreen(event.data.enabled === true);
                return;
            }
            if (event.data.type === 'new-chat') {
                lastSyncedSessionId.current = undefined;
                setFrameSession({ iframeKey: iframeKeyRef.current, sessionId: null });
                setStreamingSessionId(null);
                invalidateChatSessions();
                replaceChatUrl('/chat');
                resetMediaViewer();
            }
        };
        window.addEventListener('message', listener);
        return () => window.removeEventListener('message', listener);
    }, [openMediaViewer, closeMediaViewer, resetMediaViewer, refreshMediaViewer, setMediaViewerEntries]);

    // With cacheComponents, Next keeps a visited /chat alive (React Activity), so
    // coming back re-shows an iframe that already sent its one-time
    // `compose-ready` and the handoff is never delivered. Start a fresh blank
    // chat instead; its own `compose-ready` takes the handoff.
    const hasShownFrame = useRef(false);
    useEffect(() => {
        const startHandoffChat = () => {
            // Share snapshots keep a fixed iframe src; do not rewrite the host
            // URL out from under ChatAccessGate's public-share bypass.
            if (sessionId || shareId || view) return;
            lastSyncedSessionId.current = undefined;
            setIsIncognito(false);
            setStreamingSessionId(null);
            setBlankChatNonce((n) => n + 1);
            replaceChatUrl('/chat');
        };
        if (hasShownFrame.current && useChatHandoffStore.getState().handoff) startHandoffChat();
        hasShownFrame.current = true;
        return useChatHandoffStore.subscribe((state, prevState) => {
            if (state.handoff && state.handoff !== prevState.handoff) startHandoffChat();
        });
    }, [sessionId, shareId, view]);

    useEffect(() => {
        setStreamingSessionId(null);
    }, [sessionId, blankChatNonce]);

    // Next re-shows a kept-alive /chat: the frame follows the address that brought it back.
    useEffect(() => {
        const incognito = hasIncognitoParam();
        if (incognito === isIncognitoRef.current || (incognito && (sessionId || shareId || view))) return;
        lastSyncedSessionId.current = undefined;
        setIsIncognito(incognito);
        setBlankChatNonce((n) => n + 1);
    }, [sessionId, shareId, view]);

    // Back/Forward over entries an in-frame switch pushed: Next restores the same
    // page, so the iframe has to be told which thread the address now names.
    useEffect(() => {
        if (shareId || view) return;
        const listener = () => {
            // Back or Forward across incognito. A reload lands on whatever the address now names.
            if (isIncognitoRef.current !== hasIncognitoParam()) {
                window.location.reload();
                return;
            }
            const id = chatSessionIdFromPathname(window.location.pathname);
            if (id === undefined || id === frameSessionIdRef.current) return;
            if (id) {
                openSessionInFrameRef.current(id);
                return;
            }
            // Back to a blank `/chat`: start one in a fresh frame.
            lastSyncedSessionId.current = undefined;
            setStreamingSessionId(null);
            setBlankChatNonce((n) => n + 1);
        };
        window.addEventListener('popstate', listener);
        return () => window.removeEventListener('popstate', listener);
    }, [shareId, view]);

    const previousIframeKey = useRef(iframeKey);
    useEffect(() => {
        if (previousIframeKey.current === iframeKey) return;
        previousIframeKey.current = iframeKey;
        // A remount under a key seen before must report ready again.
        switchReadyIframeKeyRef.current = null;
        resetMediaViewer();
    }, [iframeKey, resetMediaViewer]);

    return (
        <>
            <div
                className={cn(
                    'flex overflow-hidden [&:has([data-resizing])_iframe]:pointer-events-none',
                    // Over the app shell, whose sidebar `data-chat-lifted` hides; modals still sit above it.
                    isLifted
                        ? 'fixed inset-0 z-40'
                        : 'h-dvh w-full md:border-r md:border-line lg:[&:has([data-media-viewer])]:border-r-0',
                )}
            >
                <div className={cn('relative min-w-0 flex-1', isMediaViewerOpen ? 'max-md:hidden' : undefined)}>
                    <iframe
                        ref={bridgeFrameRef}
                        key={iframeKey}
                        title="Firefly Chat"
                        src={iframeSrc}
                        className="chat-embed-frame size-full border-0 bg-transparent"
                        onLoad={() => {
                            setLoadedIframeKey(iframeKey);
                            // Share snapshots have no composer; skip the focus ping.
                            if (shareId) return;
                            // History-drawer close pings after its leave transition
                            // — Headless UI's trap still holds focus until then.
                            if (pendingComposerFocus.current) return;
                            // Move keyboard focus into the iframe so the child's
                            // mount-time composer focus actually takes — browsers
                            // otherwise keep focus on the host document after a
                            // refresh. Also ping `focus-composer` in case React
                            // mounted before this load event.
                            const frame = iframeRef.current;
                            if (!frame) return;
                            frame.focus();
                            frame.contentWindow?.postMessage(
                                { source: 'firefly-web', type: 'focus-composer' },
                                window.location.origin,
                            );
                        }}
                    />
                    {isIframeLoaded ? null : (
                        <div
                            role="status"
                            aria-busy
                            className="pointer-events-none absolute inset-0 flex items-center justify-center"
                        >
                            <LoadingIcon size="lg" className="text-second" />
                        </div>
                    )}
                </div>

                <MediaViewerPanel />
            </div>

            {shareId ? null : (
                <ChatHistoryDrawer
                    open={isHistoryOpen}
                    activeSessionId={frameSessionId}
                    streamingSessionId={streamingSessionId}
                    onClose={() => setIsHistoryOpen(false)}
                    onExited={focusComposerIfPending}
                    onSelect={(id) => {
                        pendingComposerFocus.current = true;
                        openSession(id);
                    }}
                    onNewChat={() => {
                        pendingComposerFocus.current = true;
                        resetToNewChat();
                    }}
                    onArchive={postSessionArchived}
                    onViewAll={() => router.push('/chat/recents')}
                    onRename={(id, title) => {
                        if (id !== frameSessionId) return;
                        iframeRef.current?.contentWindow?.postMessage(
                            { source: 'firefly-web', type: 'session-renamed', sessionId: id, title },
                            window.location.origin,
                        );
                    }}
                />
            )}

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

            <ChatArtifactPickerModal
                open={isArtifactPickerOpen}
                onClose={() => setIsArtifactPickerOpen(false)}
                onExited={focusComposerIfPending}
                onPick={(artifact) => {
                    pendingComposerFocus.current = true;
                    setIsArtifactPickerOpen(false);
                    iframeRef.current?.contentWindow?.postMessage(
                        {
                            source: 'firefly-web',
                            type: 'attach-artifact',
                            artifact: {
                                artifactId: artifact.artifactId,
                                version: artifact.latestVersion,
                                filename: artifact.filename,
                                mediaType: artifact.mediaType,
                            },
                        },
                        window.location.origin,
                    );
                }}
                onViewAll={() => {
                    setIsArtifactPickerOpen(false);
                    router.push(artifactsPagePath(frameSessionId));
                }}
            />

            <ChatSettingsModal
                open={settingsModal.open}
                initialSection={settingsModal.section}
                onClose={closeSettingsModal}
                activeSessionId={frameSessionId}
                onOpenSession={(id) => {
                    closeSettingsModal();
                    openSession(id);
                }}
                onDeleteSession={(id) => {
                    if (id !== frameSessionId) return;
                    closeSettingsModal();
                    resetToNewChat();
                }}
                onArchiveAllSessions={() => {
                    if (!frameSessionId) return;
                    // Same as archiving the open thread from the drawer: it stays open, marked archived.
                    iframeRef.current?.contentWindow?.postMessage(
                        { source: 'firefly-web', type: 'session-archived', sessionId: frameSessionId },
                        window.location.origin,
                    );
                }}
                onDeleteAllSessions={() => {
                    if (!frameSessionId) return;
                    closeSettingsModal();
                    resetToNewChat();
                }}
            />
        </>
    );
});
