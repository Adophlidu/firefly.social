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
