'use client';

import { PageRoute } from '@dimensiondev/enums';
import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { memo, useEffect, useState } from 'react';

import { dynamic } from '#/esm/dynamic.js';
import { usePathname } from '#/esm/navigation.js';
import { canHostFloatingWindow, FLOATING_WINDOW_MEDIA_QUERY } from '#/helpers/canHostFloatingWindow.js';
import { useChatAccess } from '#/hooks/useChatAccess.js';
import { useDockPlacement } from '#/hooks/useDockLayout.js';
import { useDockStore } from '#/store/useDockStore.js';

const ChatMiniPanel = dynamic(() => import('#/components/ChatMiniPanel.js').then((module) => module.ChatMiniPanel), {
    ssr: false,
});

function closeChatCompanion() {
    useDockStore.getState().close('chat');
}

/** Mounted once the window was first opened, so a page that never opens it never asks for the AI quota. */
const ChatMiniPanelSlot = memo(function ChatMiniPanelSlot() {
    const dockState = useDockStore.use.companions().chat;
    const placement = useDockPlacement('chat');
    const { hasAccess, isLoading } = useChatAccess();
    const hasNoAccess = !hasAccess && !isLoading;

    // Signed out, or the account lost its AI access: the frame would only show the gate.
    useEffect(() => {
        if (hasNoAccess) closeChatCompanion();
    }, [hasNoAccess]);

    if (dockState === 'closed' || !hasAccess) return null;

    return (
        <ChatMiniPanel
            placement={placement}
            onMinimize={() => useDockStore.getState().minimize('chat')}
            // Minimized or overflowed: `open` expands it and brings it to the front either way.
            onRestore={() => useDockStore.getState().open('chat')}
            onClose={closeChatCompanion}
        />
    );
});

/**
 * Host of the docked Firefly AI window (`ChatMiniPanel`), opened by `controllers/openChatMiniWindow.ts`.
 * Expanded/minimized/closed lives in the dock store; closing unmounts the frame.
 *
 * Only one chat may take an "Ask Firefly AI" handoff, so the window never runs on the full chat
 * (`/chat/**`, whose embed takes it): it closes there, below the floating-window breakpoint (where
 * it would be display:none but still live), and on pages without the iframe bridge.
 */
export const ChatMiniPanelHost = memo(function ChatMiniPanelHost() {
    const pathname = usePathname();
    const dockState = useDockStore.use.companions().chat;
    const isWideEnough = useMediaQuery(FLOATING_WINDOW_MEDIA_QUERY, true);
    const [hasOpened, setHasOpened] = useState(false);

    useEffect(() => {
        if (dockState !== 'closed') setHasOpened(true);
    }, [dockState]);

    useEffect(() => {
        if (isRoutePathname(pathname, PageRoute.Chat) || !isWideEnough || !canHostFloatingWindow()) {
            closeChatCompanion();
        }
    }, [isWideEnough, pathname]);

    useEffect(() => closeChatCompanion, []);

    if (!hasOpened) return null;

    return <ChatMiniPanelSlot />;
});
