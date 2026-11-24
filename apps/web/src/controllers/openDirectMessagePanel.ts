import { PageRoute } from '@dimensiondev/enums';

import { canHostFloatingWindow, FLOATING_WINDOW_MEDIA_QUERY } from '#/helpers/canHostFloatingWindow.js';

export interface DirectMessagePanelTarget {
    targetUserId: string;
    name: string;
    handle: string;
    avatarUrl?: string;
}

export const OPEN_DIRECT_MESSAGE_PANEL_EVENT = 'open-direct-message-panel';

/** The floating window is a desktop affordance; narrower viewports get the full page instead. */
export const DIRECT_MESSAGE_PANEL_MEDIA_QUERY = FLOATING_WINDOW_MEDIA_QUERY;

/**
 * Ask the host (`components/DirectMessagePanelHost.tsx`) to open the floating DM window.
 *
 * Returns false when this page cannot host it, having sent the caller's user to the full-page
 * conversation instead — the same destination the small-screen entry points link to — so every
 * "message this profile" affordance stays live without each one re-deriving the conditions.
 */
export function openDirectMessagePanel(target: DirectMessagePanelTarget) {
    if (!window.matchMedia(DIRECT_MESSAGE_PANEL_MEDIA_QUERY).matches) return false;

    if (!canHostFloatingWindow()) {
        window.location.href = `${PageRoute.Messages}?to=${encodeURIComponent(target.targetUserId)}`;
        return false;
    }

    window.dispatchEvent(
        new CustomEvent<DirectMessagePanelTarget>(OPEN_DIRECT_MESSAGE_PANEL_EVENT, {
            detail: target,
        }),
    );
    return true;
}
