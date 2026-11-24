'use client';

import { PageRoute } from '@dimensiondev/enums';
import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { useSelectedLayoutSegments } from 'next/navigation.js';
import { memo, useEffect } from 'react';

import { useAgent } from '#/components/AgentProvider.js';
import { dynamic } from '#/esm/dynamic.js';
import { usePathname } from '#/esm/navigation.js';
import { canHostFloatingWindow, FLOATING_WINDOW_MEDIA_QUERY } from '#/helpers/canHostFloatingWindow.js';
import { canMountFireflyWallet } from '#/helpers/canMountFireflyWallet.js';
import { useChatAccess } from '#/hooks/useChatAccess.js';
import { useDockPlacement } from '#/hooks/useDockLayout.js';
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';
import { useDockStore } from '#/store/useDockStore.js';

const ChatMiniPanel = dynamic(() => import('#/components/ChatMiniPanel.js').then((module) => module.ChatMiniPanel), {
    ssr: false,
});

/** The full chat takes over: a handoff the window has not taken yet is the full page's to take. */
function closeForFullChat() {
    useDockStore.getState().close('chat');
}

/**
 * The window goes away with no full chat taking over: a handoff its frame never took must not be
 * sent by surprise the next time the user opens /chat.
 */
function dismissChatCompanion() {
    useChatHandoffStore.getState().clear();
    useDockStore.getState().close('chat');
}

function minimizeChatCompanion() {
    useDockStore.getState().minimize('chat');
}

/** Minimized or overflowed: `open` expands it and brings it to the front either way. */
function restoreChatCompanion() {
    useDockStore.getState().open('chat');
}

/**
 * Mounted only while the window is open, so a page without it neither asks for the AI quota nor
 * re-renders on resize (the dock placement follows the viewport).
 */
const ChatMiniPanelSlot = memo(function ChatMiniPanelSlot() {
    const agent = useAgent();
    const segments = useSelectedLayoutSegments();
    const placement = useDockPlacement('chat', canMountFireflyWallet(agent, segments));
    const { isLogin, hasAccess, isLoading } = useChatAccess();
    // Signed out (the quota snapshot may still hold the previous account's), or the account lost
    // its AI access: the frame would show another account's thread, or only the gate.
    const shouldClose = !isLogin || (!hasAccess && !isLoading);

    useEffect(() => {
        if (shouldClose) dismissChatCompanion();
    }, [shouldClose]);

    if (!isLogin || !hasAccess) return null;

    return (
        <ChatMiniPanel
            placement={placement}
            onMinimize={minimizeChatCompanion}
            onRestore={restoreChatCompanion}
            onClose={dismissChatCompanion}
            onOpenFullChat={closeForFullChat}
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

    useEffect(() => {
        if (isRoutePathname(pathname, PageRoute.Chat)) closeForFullChat();
        else if (!isWideEnough || !canHostFloatingWindow()) dismissChatCompanion();
    }, [isWideEnough, pathname]);

    useEffect(() => dismissChatCompanion, []);

    if (dockState === 'closed') return null;

    return <ChatMiniPanelSlot />;
});
