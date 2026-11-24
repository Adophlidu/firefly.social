import { PageRoute } from '@dimensiondev/enums';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';

import { canHostFloatingWindow, FLOATING_WINDOW_MEDIA_QUERY } from '#/helpers/canHostFloatingWindow.js';
import { type ChatHandoff, useChatHandoffStore } from '#/store/useChatHandoffStore.js';
import { useDockStore } from '#/store/useDockStore.js';

/**
 * Open the docked Firefly AI window (`components/ChatMiniPanelHost.tsx`) instead of leaving the
 * page: with an "Ask Firefly AI" handoff, or without one from the dock's Firefly AI launcher.
 *
 * Without a handoff an existing conversation is left alone: a closed window opens on a blank
 * chat, a minimized one is restored, an expanded one stays as it is.
 *
 * Returns false, having changed nothing, where the window cannot appear: a narrow viewport, a page
 * without the iframe bridge, or the full chat itself (whose embed takes the handoff). The caller
 * then takes the full-page route.
 */
export function openChatMiniWindow(handoff?: ChatHandoff) {
    if (!window.matchMedia(FLOATING_WINDOW_MEDIA_QUERY).matches) return false;
    if (!canHostFloatingWindow()) return false;
    if (isRoutePathname(stripLocalePathname(window.location.pathname), PageRoute.Chat)) return false;

    const dock = useDockStore.getState();
    if (!handoff) {
        if (dock.companions.chat !== 'expanded') dock.open('chat');
        return true;
    }

    // The window's frame takes the handoff on its `compose-ready`; an already-open window starts a
    // fresh chat for it (see ChatMiniPanel).
    useChatHandoffStore.getState().set(handoff);
    dock.open('chat');
    return true;
}
