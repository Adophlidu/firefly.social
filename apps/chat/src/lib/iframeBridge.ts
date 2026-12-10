import {
    IframeBridgeMethod,
    iframeBridgeProvider,
    type IframeBridgeRequestArguments,
} from '@dimensiondev/iframe-bridge';
import type { ChatFilePreviewKind } from '@dimensiondev/ui/chatFilePreview';
import type { MessageSource } from '@dimensiondev/ui/messageSources';
import { type ClientToolInvocation, toUserClientToolInvocation } from '@dimensiondev/ui/userClientTools';

import type { ArtifactAttachmentRef } from '#/lib/artifactHandoff.js';

/**
 * True when this app is mounted inside a same-origin iframe (embedded in
 * firefly-web or firefly-wallet), as opposed to a direct top-level
 * navigation to /chat.
 */
export function isEmbedded(): boolean {
    try {
        return window.self !== window.top;
    } catch {
        return true;
    }
}

/** Ask the host to open its login flow. No-op outside an iframe. */
export function requestHostLogin() {
    if (!isEmbedded()) return;
    void iframeBridgeProvider.request(IframeBridgeMethod.LOGIN, {});
}

export type HostSnackbarType = IframeBridgeRequestArguments[IframeBridgeMethod.ENQUEUE_MESSAGE]['type'];

export interface HostEnqueueMessageOptions {
    description?: string;
    href?: string;
    /** Localized label for the `href` action; the host defaults to "Open link". */
    actionLabel?: string;
    duration?: number;
}

/**
 * Ask the host to show a snackbar in ITS OWN document. A snackbar rendered
 * inside this iframe is clipped to the iframe's box and sits wherever the host
 * placed the frame; the host's lands at the real viewport corner like every
 * other Firefly toast. No-op outside an iframe: `useEnqueueSnackbar` falls back
 * to this app's own SnackbarProvider there.
 */
export function requestHostEnqueueMessage(
    type: HostSnackbarType,
    message: string,
    options: HostEnqueueMessageOptions = {},
) {
    if (!isEmbedded()) return;
    void iframeBridgeProvider.request(IframeBridgeMethod.ENQUEUE_MESSAGE, {
        type,
        message,
        ...(options.description ? { description: options.description } : {}),
        ...(options.href ? { href: options.href } : {}),
        ...(options.actionLabel ? { actionLabel: options.actionLabel } : {}),
        ...(options.duration !== undefined ? { duration: options.duration } : {}),
    });
}

/**
 * Ask the host wrapper to mirror this session id into ITS OWN top-level URL
 * (`/chat/<sessionId>`). Not part of `@dimensiondev/iframe-bridge`: that
 * package's request/response RPC is shared by every iframe host, including
 * the wallet, which has no stake in this — this is a fire-and-forget signal
 * specific to the /chat host wrapper. Same-origin only, checked via
 * `targetOrigin` on `postMessage`: real deployments reach this same-origin
 * through the /chat-iframe reverse proxy
 * (apps/web/.next-config/rewrite.config.json), so `window.location.origin`
 * here already equals the host's. A cross-origin local dev setup (different
 * ports) never delivers the message — the browser drops it silently — which
 * matches every other same-origin-only bridge feature in this app.
 *
 * This is what actually survives a refresh: this app's own
 * `history.replaceState` calls (see ChatSession.tsx) only ever touch the
 * iframe's own internal URL, which is invisible to the browser's address bar
 * and is exactly what gets thrown away and reloaded fresh — from this app's
 * root, with no session — every time the TOP-level page reloads. The host
 * listens on `(normal)/chat/[sessionId]/page.tsx` and applies this with a raw
 * `history.replaceState` too, not a Next.js router navigation: a real route
 * transition would re-render the host tree and reset the iframe's `src`,
 * reloading the very conversation this is trying to preserve.
 */
export function requestHostSessionSync(sessionId: string) {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'session', sessionId }, window.location.origin);
}

/** Tell the host a thread was bookmarked or unbookmarked so its Bookmarks tab refetches. */
export function requestHostBookmarkSync(sessionId: string) {
    if (!isEmbedded()) return;
    window.parent.postMessage(
        { source: 'firefly-chat', type: 'session-bookmarked', sessionId },
        window.location.origin,
    );
}

/** Tell the host a thread was renamed here so its history lists refetch. */
export function requestHostSessionsChanged() {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'sessions-changed' }, window.location.origin);
}

/** Ask the host to archive or delete this thread: its site-wide confirmation can cover the whole page. */
export function requestHostSessionAction(action: 'archive' | 'delete', sessionId: string | null) {
    if (!isEmbedded() || !sessionId) return;
    window.parent.postMessage(
        { source: 'firefly-chat', type: 'session-action', action, sessionId },
        window.location.origin,
    );
}

/** Ask the host wrapper to drop back to the plain `/chat` URL (no session id). */
export function requestHostNewChat() {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'new-chat' }, window.location.origin);
}

/**
 * Tell the host this frame entered or left incognito, so it mirrors `?incognito`
 * into its URL. The frame stays in the column; fullscreen is what lifts it.
 */
export function requestHostIncognito(enabled: boolean) {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'incognito', enabled }, window.location.origin);
}

/** Ask the host to lift this frame over its app shell, or to put it back. */
export function requestHostFullscreen(enabled: boolean) {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'fullscreen', enabled }, window.location.origin);
}

export interface HostFullscreenMessage {
    source: 'firefly-web';
    type: 'fullscreen';
    enabled: boolean;
}

/** Host → iframe: whether the frame is lifted over the app shell. */
export function isHostFullscreenMessage(data: unknown): data is HostFullscreenMessage {
    if (typeof data !== 'object' || data === null) return false;
    const message = data as { source?: unknown; type?: unknown; enabled?: unknown };
    return message.source === 'firefly-web' && message.type === 'fullscreen' && typeof message.enabled === 'boolean';
}

/**
 * Host → iframe: focus the composer. Sent on iframe load (page open /
 * refresh) and after the host history drawer finishes closing, so focus
 * can land on the textarea once Headless UI's dialog trap has released.
 * Same-origin only; a cross-origin local-dev iframe never delivers this,
 * matching the other bridge signals.
 */
export function isHostFocusComposerMessage(data: unknown): data is { source: 'firefly-web'; type: 'focus-composer' } {
    return (
        typeof data === 'object' &&
        data !== null &&
        (data as { source?: unknown }).source === 'firefly-web' &&
        (data as { type?: unknown }).type === 'focus-composer'
    );
}

/**
 * Host → iframe: the history drawer's New chat was clicked while the host
 * still thinks this is a blank `/chat`. The iframe drops a local thread
 * (a stream that failed before a session id existed) and ignores the ping
 * when the page is actually empty, so an unsent draft is left alone.
 */
export function isHostResetChatMessage(data: unknown): data is { source: 'firefly-web'; type: 'reset-chat' } {
    return (
        typeof data === 'object' &&
        data !== null &&
        (data as { source?: unknown }).source === 'firefly-web' &&
        (data as { type?: unknown }).type === 'reset-chat'
    );
}

/** Host → iframe: the currently viewed thread was renamed in the host history drawer. */
export function isHostSessionRenamedMessage(
    data: unknown,
): data is { source: 'firefly-web'; type: 'session-renamed'; sessionId: string; title: string } {
    return (
        typeof data === 'object' &&
        data !== null &&
        (data as { source?: unknown }).source === 'firefly-web' &&
        (data as { type?: unknown }).type === 'session-renamed' &&
        typeof (data as { sessionId?: unknown }).sessionId === 'string' &&
        typeof (data as { title?: unknown }).title === 'string'
    );
}

/**
 * Host → iframe: the currently viewed thread was archived from the host
 * history drawer. Standalone chat sets this locally via ChatHistoryPanel;
 * embedded chat has to hear it from the host, or the composer would stay
 * writable until the next reload.
 */
export function isHostSessionArchivedMessage(
    data: unknown,
): data is { source: 'firefly-web'; type: 'session-archived'; sessionId: string } {
    return (
        typeof data === 'object' &&
        data !== null &&
        (data as { source?: unknown }).source === 'firefly-web' &&
        (data as { type?: unknown }).type === 'session-archived' &&
        typeof (data as { sessionId?: unknown }).sessionId === 'string'
    );
}

/** Tell the host this frame listens for `open-session`, so it can switch threads without reloading the iframe. */
export function requestHostSessionSwitchReady() {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'session-switch-ready' }, window.location.origin);
}

export interface HostOpenSessionMessage {
    source: 'firefly-web';
    type: 'open-session';
    sessionId: string;
}

/** Host → iframe: show another thread in this frame, picked from the host's history drawer or settings. */
export function isHostOpenSessionMessage(data: unknown): data is HostOpenSessionMessage {
    if (typeof data !== 'object' || data === null) return false;
    const message = data as { source?: unknown; type?: unknown; sessionId?: unknown };
    return (
        message.source === 'firefly-web' &&
        message.type === 'open-session' &&
        typeof message.sessionId === 'string' &&
        message.sessionId !== '' &&
        !message.sessionId.includes('/')
    );
}

/**
 * Ask the host wrapper to open ITS OWN history drawer, rendered outside the
 * iframe so its `fixed inset-0` covers the real browser viewport instead of
 * being clipped to the iframe's box. A standalone (non-embedded) load has no
 * host to ask, so it keeps using this app's own ChatHistoryPanel instead.
 */
export function requestHostOpenHistory() {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'open-history' }, window.location.origin);
}

/**
 * Ask the host wrapper to open ITS OWN sources drawer for one reply, beside the
 * history drawer, instead of one clipped to this iframe. The host re-validates
 * every entry. No-op outside an iframe.
 */
export function requestHostOpenSources(sources: readonly MessageSource[]) {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'open-sources', sources }, window.location.origin);
}

/** Ask the host to open the settings page (`/chat/settings/<section>`), optionally on Usage or Usage › Redeem. */
export function requestHostOpenSettings(section?: 'usage' | 'redeem') {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'open-settings', section }, window.location.origin);
}

/**
 * Ask the host for a cached `ai-quota` snapshot (instant lock). Chat fetches its own
 * quota through `@dimensiondev/ai-quota`; this is only a host mirror when embedded.
 */
export function requestHostAiQuota({ refresh = false }: { refresh?: boolean | 'force' } = {}) {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'request-ai-quota', refresh }, window.location.origin);
}

export interface HostAiQuotaMessage {
    source: 'firefly-web';
    type: 'ai-quota';
    /** Locks the composer until more quota is redeemed. */
    limitReached: boolean;
    /** Share of the granted quota already spent, 0–100; drives the usage warning. */
    usedPercent?: number;
}

/** Host → iframe: whether the AI quota is used up. */
export function isHostAiQuotaMessage(data: unknown): data is HostAiQuotaMessage {
    if (typeof data !== 'object' || data === null) return false;
    const message = data as Partial<Record<keyof HostAiQuotaMessage, unknown>>;
    return (
        message.source === 'firefly-web' &&
        message.type === 'ai-quota' &&
        typeof message.limitReached === 'boolean' &&
        (message.usedPercent === undefined || typeof message.usedPercent === 'number')
    );
}

export interface HostAiQuotaInvalidateMessage {
    source: 'firefly-web';
    type: 'ai-quota-invalidate';
}

/** Host → iframe: drop the soft TTL and refetch (after redeem / billed turn). */
export function isHostAiQuotaInvalidateMessage(data: unknown): data is HostAiQuotaInvalidateMessage {
    return (
        typeof data === 'object' &&
        data !== null &&
        (data as { source?: unknown }).source === 'firefly-web' &&
        (data as { type?: unknown }).type === 'ai-quota-invalidate'
    );
}

/**
 * Ask the host wrapper to open ITS OWN credential manager modal, rendered
 * outside the iframe so its `fixed inset-0` backdrop covers the real browser
 * viewport. The in-chat credential tool (a bind card) only opens this — the
 * list / connect / disconnect UI all lives host-side. `provider` and
 * `resumeCallback` come from the bind card: `resumeCallback` is the parked
 * turn's one-time resume callback, passed back verbatim on connect so the
 * agent resumes it. No-op outside an iframe: a standalone (non-embedded) load
 * has no host to ask, so it wires no bind affordance at all.
 */
export function requestHostOpenCredentials(provider?: string, resumeCallback?: string) {
    if (!isEmbedded()) return;
    window.parent.postMessage(
        { source: 'firefly-chat', type: 'open-credentials', provider, resumeCallback },
        window.location.origin,
    );
}

/**
 * Tell the host history drawer whether this session is currently streaming
 * so its row can show a live indicator. Cleared on unmount / when the turn
 * settles. No-op outside an iframe.
 */
export function requestHostStreamingStatus(sessionId: string, streaming: boolean) {
    if (!isEmbedded()) return;
    window.parent.postMessage(
        { source: 'firefly-chat', type: 'streaming', sessionId, streaming },
        window.location.origin,
    );
}

export interface MediaViewerEntryPayload {
    url: string;
    title: string;
}

/**
 * Ask the host wrapper to open its Media Viewer panel next to the chat,
 * previewing a URL the agent produced (e.g. a sandbox-hosted page). Rendered
 * host-side, not inside this iframe, so it can sit beside — not on top of —
 * the conversation. `offline` renders the copy saved in this browser instead
 * of the (stopped) sandbox page. No-op outside an embedded load.
 */
export function requestHostOpenMediaViewer(url: string, title?: string, offline = false) {
    if (!isEmbedded()) return;
    window.parent.postMessage(
        { source: 'firefly-chat', type: 'open-media-viewer', url, title, offline },
        window.location.origin,
    );
}

/**
 * Ask the host Media Viewer to preview a file the user attached. `url` is the
 * attachment's blob URL from this same-origin iframe; the host re-checks it and
 * renders by `kind`, never as a page.
 */
export function requestHostOpenFilePreview(file: { url: string; filename: string; kind: ChatFilePreviewKind }) {
    if (!isEmbedded()) return;
    window.parent.postMessage(
        { source: 'firefly-chat', type: 'open-file-preview', url: file.url, title: file.filename, kind: file.kind },
        window.location.origin,
    );
}

/**
 * Ask the host to open an image gallery in its full-screen post media viewer.
 * Returns `false` outside an embedded load so the caller can follow the link instead.
 */
export function requestHostOpenImagePreview(images: ReadonlyArray<{ url: string; alt: string }>, index: number) {
    if (!isEmbedded()) return false;
    window.parent.postMessage(
        {
            source: 'firefly-chat',
            type: 'open-image-preview',
            images: images.map(({ url, alt }) => ({ url, alt })),
            index,
        },
        window.location.origin,
    );
    return true;
}

/**
 * Keep the host viewer's version list in sync with this thread's sandbox
 * previews, even while the panel is closed, so History is complete the
 * moment the user opens it.
 */
export function requestHostSyncMediaViewerEntries(entries: readonly MediaViewerEntryPayload[]) {
    if (!isEmbedded()) return;
    window.parent.postMessage(
        { source: 'firefly-chat', type: 'sync-media-viewer-entries', entries },
        window.location.origin,
    );
}

/** Ask the host wrapper to close the Media Viewer panel. */
export function requestHostCloseMediaViewer() {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'close-media-viewer' }, window.location.origin);
}

/** Reload the host Media Viewer iframe after the agent writes a file. */
export function requestHostRefreshMediaViewer() {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'refresh-media-viewer' }, window.location.origin);
}

/**
 * Tell the host an agent turn just finished while the user was not actively
 * watching, so it can raise an in-app notification card. Fire-and-forget: the
 * host owns the decision of whether and when to show it (it is the top-level
 * document that sees the real focus/visibility state). No-op outside an
 * iframe — a standalone `/chat` load has no host to notify.
 */
export function requestHostChatNotification(sessionId: string, summary: string) {
    if (!isEmbedded()) return;
    void iframeBridgeProvider.request(
        IframeBridgeMethod.CHAT_NOTIFICATION,
        { sessionId, summary },
        { awaitResponse: false },
    );
}

/**
 * Ask the host to open the Firefly Wallet order form for a perps market. The wallet lives in
 * the host page, so this only does something when embedded there.
 */
export function requestHostOpenPerpsOrder(coin: string, direction: 'buy' | 'sell') {
    if (!isEmbedded()) return;
    void iframeBridgeProvider.request(
        IframeBridgeMethod.CHAT_OPEN_PERPS_ORDER,
        { coin, direction },
        { awaitResponse: false },
    );
}

/**
 * Ask the host to open its post composer with `text` filled in. The user edits and publishes
 * there; nothing is posted from here. Only does something when embedded in the Firefly host.
 */
export function requestHostOpenComposer(text: string) {
    if (!isEmbedded()) return;
    void iframeBridgeProvider.request(IframeBridgeMethod.COMPOSE, { text }, { awaitResponse: false });
}

/**
 * Tell the host this blank chat is mounted and listening, so it can hand over
 * an entity the user picked on a Firefly detail page (the "Ask Firefly AI"
 * entry). A handshake rather than a push on iframe `load`: the child hydrates
 * after `load`, so a message sent then could land before anyone listens.
 */
export function requestHostComposeReady() {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'compose-ready' }, window.location.origin);
}

/**
 * Tell the host the handoff from `compose` is on screen, so it can reveal the frame it kept
 * hidden meanwhile (the blank chat would otherwise flash first). Waits two frames so the
 * composed state has painted.
 */
export function requestHostComposeApplied() {
    if (!isEmbedded()) return;
    requestAnimationFrame(() =>
        requestAnimationFrame(() =>
            window.parent.postMessage({ source: 'firefly-chat', type: 'compose-applied' }, window.location.origin),
        ),
    );
}

export interface HostComposeMessage {
    source: 'firefly-web';
    type: 'compose';
    /** The card, validated with `toUserClientToolInvocation` before use. */
    tool?: unknown;
    /** A library file to attach instead, validated with `parseArtifactAttachmentRef`. */
    artifact?: unknown;
    prompt?: string;
    autoSend?: boolean;
}

/** Host → iframe: attach an entity card or a library file to the composer, optionally sending a preset prompt. */
export function isHostComposeMessage(data: unknown): data is HostComposeMessage {
    if (typeof data !== 'object' || data === null) return false;
    const message = data as { source?: unknown; type?: unknown; prompt?: unknown; autoSend?: unknown };
    return (
        message.source === 'firefly-web' &&
        message.type === 'compose' &&
        (message.prompt === undefined || typeof message.prompt === 'string') &&
        (message.autoSend === undefined || typeof message.autoSend === 'boolean')
    );
}

/**
 * Ask the host which entity (post, profile, token, perps market, ...) its page
 * shows, so the blank chat's starter prompts can lead with questions about it.
 * Sent once the blank chat is listening, like `requestHostComposeReady`. Only
 * the host's mini window answers; no reply leaves the generic prompts alone.
 */
export function requestHostPageContext() {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'request-page-context' }, window.location.origin);
}

/** Tell the host a page question was picked (its index in `prompts`), for telemetry. Fire-and-forget. */
export function requestHostPagePromptSelected(index: number) {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'page-prompt-selected', index }, window.location.origin);
}

/** At most this many page questions lead the starter prompts. */
const HOST_PAGE_PROMPTS_MAX = 6;

/** The entity on the host page, validated: every string is already localized by the host. */
export interface HostPageContext {
    kind: string;
    /** Heads the page's questions, e.g. "Ask about BTC" or "Ask about this post". */
    heading: string;
    /** The entity card a picked question is sent with; `null` when the questions stand on their own. */
    card: ClientToolInvocation | null;
    prompts: string[];
}

interface HostPageContextMessage {
    source: 'firefly-web';
    type: 'page-context';
    /** Parse with `parseHostPageContext`; `null` means the page has no entity. */
    context?: unknown;
}

/**
 * Host → iframe: the entity on the host page, as the reply to
 * `request-page-context` and again whenever the host navigates.
 */
export function isHostPageContextMessage(data: unknown): data is HostPageContextMessage {
    if (typeof data !== 'object' || data === null) return false;
    const message = data as { source?: unknown; type?: unknown };
    return message.source === 'firefly-web' && message.type === 'page-context';
}

function nonEmptyString(value: unknown): string | null {
    return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/**
 * Validates the untrusted `context` of a `page-context` message. A context
 * with an unusable card or no question is treated as no context at all.
 */
export function parseHostPageContext(context: unknown): HostPageContext | null {
    if (typeof context !== 'object' || context === null) return null;
    const record = context as Record<string, unknown>;
    const kind = nonEmptyString(record.kind);
    const heading = nonEmptyString(record.heading);
    if (!kind || !heading) return null;
    // A card is optional, but one that is sent has to be usable.
    const card = record.tool === undefined ? null : toUserClientToolInvocation(record.tool);
    if ((record.tool !== undefined && !card) || !Array.isArray(record.prompts)) return null;
    const prompts = [
        ...new Set(record.prompts.map(nonEmptyString).filter((prompt): prompt is string => prompt !== null)),
    ].slice(0, HOST_PAGE_PROMPTS_MAX);
    if (!prompts.length) return null;
    return { kind, heading, card, prompts };
}

/** Host → iframe: attach a library file to the open thread's composer, validated with `parseArtifactAttachmentRef`. */
export function isHostAttachArtifactMessage(
    data: unknown,
): data is { source: 'firefly-web'; type: 'attach-artifact'; artifact?: unknown } {
    if (typeof data !== 'object' || data === null) return false;
    const message = data as { source?: unknown; type?: unknown };
    return message.source === 'firefly-web' && message.type === 'attach-artifact';
}

/** Ask the host to show the Artifacts page (`/chat/artifacts`). */
export function requestHostOpenArtifacts() {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'open-artifacts' }, window.location.origin);
}

/** Ask the host to open the file picker over the thread; the pick comes back as `attach-artifact`. */
export function requestHostOpenArtifactPicker() {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'open-artifact-picker' }, window.location.origin);
}

/** Ask the host to leave the Artifacts page for a blank chat, with `artifact` attached to its composer if given. */
export function requestHostOpenChat(options: { artifact?: ArtifactAttachmentRef } = {}) {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'firefly-chat', type: 'open-chat', ...options }, window.location.origin);
}
