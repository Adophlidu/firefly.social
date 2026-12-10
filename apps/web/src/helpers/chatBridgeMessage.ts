// Message contract with the chat iframe (apps/chat's src/lib/iframeBridge.ts:
// requestHostSessionSync / requestHostBookmarkSync / requestHostSessionsChanged / requestHostSessionAction / requestHostNewChat / requestHostOpenHistory /
// requestHostOpenSources /
// requestHostStreamingStatus / requestHostOpenMediaViewer / requestHostOpenImagePreview /
// requestHostSyncMediaViewerEntries / requestHostRefreshMediaViewer /
// requestHostCloseMediaViewer / requestHostOpenCredentials / requestHostOpenSettings /
// requestHostAiQuota / requestHostComposeReady / requestHostComposeApplied / requestHostSessionSwitchReady /
// requestHostOpenArtifacts / requestHostOpenArtifactPicker / requestHostOpenChat / requestHostIncognito /
// requestHostFullscreen / inbound fullscreen /
// the layout's inline `painted` script / inbound focus-composer / inbound
// session-archived / inbound session-renamed / inbound compose / inbound attach-artifact / inbound open-session
// / outbound reset-chat / outbound ai-quota / request-page-context + page-prompt-selected and outbound
// page-context, the docked window's starter prompts). Not part of
// @dimensiondev/iframe-bridge: that package's request/response RPC is shared
// by every iframe host, including the wallet, which has no stake in this —
// these are fire-and-forget signals specific to the chat wrappers (the full
// page's ChatEmbed and the docked ChatMiniPanel).
export interface ChatBridgeMessage {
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
        | 'request-page-context'
        | 'page-prompt-selected'
        | 'compose-ready'
        | 'compose-applied'
        | 'painted'
        | 'session-switch-ready'
        | 'streaming'
        | 'open-media-viewer'
        | 'open-file-preview'
        | 'open-image-preview'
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
    /** open-image-preview: the gallery's images; re-validated, never trusted as-is. */
    images?: unknown;
    /** open-file-preview: how to render the attachment; validated, never trusted as a type. */
    kind?: unknown;
    /** open-credentials: the bind card's provider id and one-time resume callback. */
    provider?: string;
    resumeCallback?: string;
    /** open-settings: `usage` opens the Usage section; `redeem` opens Usage on Redeem. */
    section?: unknown;
    /** request-ai-quota: `true` soft-refetch; `'force'` bypasses the client TTL. */
    refresh?: boolean | 'force';
    /** page-prompt-selected: which starter prompt was picked; open-image-preview: the clicked image. Validated, never trusted as a number. */
    index?: unknown;
    /** open-chat: a library file to attach to the new chat's composer; validated by the iframe. */
    artifact?: unknown;
}

export function isChatBridgeMessage(data: unknown): data is ChatBridgeMessage {
    return typeof data === 'object' && data !== null && (data as { source?: unknown }).source === 'firefly-chat';
}

/** The settings section an `open-settings` message may name; anything else opens the default section. */
export function toChatSettingsOpenSection(section: unknown): 'usage' | 'redeem' | undefined {
    return section === 'usage' || section === 'redeem' ? section : undefined;
}
