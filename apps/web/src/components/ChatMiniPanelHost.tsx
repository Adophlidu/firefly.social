'use client';

import { PageRoute } from '@dimensiondev/enums';
import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { memo, useEffect, useRef, useSyncExternalStore } from 'react';

import { dynamic } from '#/esm/dynamic.js';
import { usePathname } from '#/esm/navigation.js';
import { canHostFloatingWindow, FLOATING_WINDOW_MEDIA_QUERY } from '#/helpers/canHostFloatingWindow.js';
import { isCampaignDockEntryHidden } from '#/helpers/isCampaignDockEntryHidden.js';
import { useChatLauncherAccess } from '#/hooks/useChatLauncherAccess.js';
import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';
import { useDockPlacement } from '#/hooks/useDockLayout.js';
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';
import { useDockStore } from '#/store/useDockStore.js';

function loadChatMiniPanel() {
    return import('#/components/ChatMiniPanel.js');
}

const ChatMiniPanel = dynamic(() => loadChatMiniPanel().then((module) => module.ChatMiniPanel), {
    ssr: false,
});

/** Preload the panel chunk when the user hovers or focuses the Firefly AI Dock icon. */
function warmUpChatMiniPanel() {
    void loadChatMiniPanel();
}

function subscribeToNothing() {
    return () => {};
}

function canHostFloatingWindowOnServer() {
    return false;
}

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
    useDockStore.getState().setChatBadge({ isStreaming: false, hasUnreadReply: false });
    useDockStore.getState().close('chat');
}

function minimizeChatCompanion() {
    useDockStore.getState().minimize('chat');
}

/** Mounted only while the window is open or minimized, so only then does the page load its chunk. */
const ChatMiniPanelSlot = memo(function ChatMiniPanelSlot({ hasAccess }: { hasAccess: boolean }) {
    const placement = useDockPlacement('chat');

    // Signed out, chat disabled, or the account lost its AI access: unmount the frame immediately.
    useEffect(() => {
        if (!hasAccess) dismissChatCompanion();
    }, [hasAccess]);

    // Another Firefly account with AI access: tear down the previous account's thread.
    const uid = useCurrentFireflyAccountUID();
    const uidRef = useRef(uid);
    useEffect(() => {
        const previous = uidRef.current;
        uidRef.current = uid;
        if (previous && uid && previous !== uid) dismissChatCompanion();
    }, [uid]);

    if (!hasAccess) return null;

    return <ChatMiniPanel placement={placement} onMinimize={minimizeChatCompanion} onOpenFullChat={closeForFullChat} />;
});

/**
 * Host of the docked Firefly AI window (`ChatMiniPanel`) and its slot in the unified Floating Dock.
 * Expanded/minimized/closed lives in `useDockStore`; the persistent Dock icon toggles it without
 * loading the panel chunk until hovered, focused, or opened.
 */
export const ChatMiniPanelHost = memo(function ChatMiniPanelHost() {
    const pathname = usePathname();
    const dockState = useDockStore.use.panels().chat;
    const isWideEnough = useMediaQuery(FLOATING_WINDOW_MEDIA_QUERY, true);
    const hasAccess = useChatLauncherAccess();
    const canHost = useSyncExternalStore(subscribeToNothing, canHostFloatingWindow, canHostFloatingWindowOnServer);
    const isFullChat = isRoutePathname(pathname, PageRoute.Chat);
    const isHiddenOnCampaign = isCampaignDockEntryHidden(pathname, 'ai');
    const showSlot = hasAccess && isWideEnough && canHost && !isFullChat && !isHiddenOnCampaign;

    useEffect(() => {
        if (isFullChat) closeForFullChat();
        else if (!isWideEnough || !canHostFloatingWindow() || isHiddenOnCampaign) dismissChatCompanion();
    }, [isHiddenOnCampaign, isFullChat, isWideEnough, pathname]);

    useEffect(() => {
        const dock = useDockStore.getState();
        dock.setSlotAvailable('chat', showSlot);
        dock.setChatWarmUp(showSlot ? warmUpChatMiniPanel : null);
    }, [showSlot]);

    useEffect(
        () => () => {
            const dock = useDockStore.getState();
            dock.setSlotAvailable('chat', false);
            dock.setChatWarmUp(null);
            dismissChatCompanion();
        },
        [],
    );

    if (dockState === 'closed') return null;

    return <ChatMiniPanelSlot hasAccess={hasAccess} />;
});
