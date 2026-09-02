import { WHITEBOARD_ROUTES } from '@dimensiondev/constants/static';
import { Agent, PageRoute, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';

export interface DirectMessagePanelTarget {
    targetUserId: string;
    name: string;
    handle: string;
    avatarUrl?: string;
}

export const OPEN_DIRECT_MESSAGE_PANEL_EVENT = 'open-direct-message-panel';

/** The floating window is a desktop affordance; narrower viewports get the full page instead. */
export const DIRECT_MESSAGE_PANEL_MEDIA_QUERY = '(min-width: 619px)';

/**
 * Whether this page can host the floating window at all.
 *
 * The window embeds the DM app, which asks the host for logins, tips, media previews and toasts
 * over the iframe bridge — and the bridge's host end (`components/IframeBridge.tsx`) is only
 * mounted under the conditions mirrored here (see app/layout-body.tsx). Where it is absent those
 * requests would post into a void, so the panel must not open at all.
 */
function canHostDirectMessagePanel(): boolean {
    if (envs.external.NEXT_PUBLIC_IFRAME_BRIDGE !== STATUS.Enabled) return false;

    // Same resolution as AgentProvider: the native app's webview launches with ?agent, and /frame
    // is treated as the app regardless.
    const pathname = stripLocalePathname(window.location.pathname);
    if (new URLSearchParams(window.location.search).get('agent') === Agent.FireflyApp) return false;
    if (pathname.startsWith('/frame')) return false;

    return !WHITEBOARD_ROUTES.some((route) => isRoutePathname(pathname, route));
}

/**
 * Ask the host (`components/DirectMessagePanelHost.tsx`) to open the floating DM window.
 *
 * Returns false when this page cannot host it, having sent the caller's user to the full-page
 * conversation instead — the same destination the small-screen entry points link to — so every
 * "message this profile" affordance stays live without each one re-deriving the conditions.
 */
export function openDirectMessagePanel(target: DirectMessagePanelTarget) {
    if (!window.matchMedia(DIRECT_MESSAGE_PANEL_MEDIA_QUERY).matches) return false;

    if (!canHostDirectMessagePanel()) {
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
