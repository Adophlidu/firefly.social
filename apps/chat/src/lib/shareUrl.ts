import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

/**
 * Public URL for a share snapshot. Always the host `/chat/share/:id` path on
 * the official Firefly origin — never this app's `/chat-iframe` basePath or
 * the current page origin (local / preview hosts should still mint a
 * firefly.social link).
 */
export function buildPublicShareUrl(shareId: string): string {
    return `${SITE_URL_OFFICIAL}/chat/share/${encodeURIComponent(shareId)}`;
}

/**
 * Host settings page on Privacy › Shared chats; Back returns to `sessionId`.
 * Embedded, pass the iframe's origin: the /chat-iframe proxy makes it the host's,
 * so the host navigates in-tab. Standalone falls back to the official origin.
 */
export function buildManageSharesUrl(sessionId: string, origin: string = SITE_URL_OFFICIAL): string {
    const params = new URLSearchParams({ section: 'shared', from: sessionId });
    return `${origin}/chat/settings?${params}`;
}
