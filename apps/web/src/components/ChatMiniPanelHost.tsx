'use client';

import { PageRoute } from '@dimensiondev/enums';
import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { FireflyAiIcon } from '@dimensiondev/icons/FireflyAiIcon';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { t } from '@lingui/core/macro';
import { useSelectedLayoutSegments } from 'next/navigation.js';
import { memo, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { useAgent } from '#/components/AgentProvider.js';
import { DockContainer, DockLauncher } from '#/components/DockLauncher.js';
import { openChatMiniWindow } from '#/controllers/openChatMiniWindow.js';
import { dynamic } from '#/esm/dynamic.js';
import { usePathname } from '#/esm/navigation.js';
import { canHostFloatingWindow, FLOATING_WINDOW_MEDIA_QUERY } from '#/helpers/canHostFloatingWindow.js';
import { canMountFireflyWallet } from '#/helpers/canMountFireflyWallet.js';
import { isCampaignDockEntryHidden } from '#/helpers/isCampaignDockEntryHidden.js';
import type { DockLauncherPlacement } from '#/helpers/resolveDockLayout.js';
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

/** The launcher is about to be clicked: fetch the window's chunk, without mounting anything. */
function warmUpChatMiniPanel() {
    void loadChatMiniPanel();
}

/** A blank chat, or the minimized conversation restored; the host's own checks already passed. */
function openChatFromLauncher() {
    openChatMiniWindow();
}

/** The stand-in launcher's window is already opening. */
function noop() {}

function setChatIdleLauncher(shown: boolean) {
    useDockStore.getState().setIdleLauncher('chat', shown);
}

/** `canHostFloatingWindow` reads the location, which re-renders the host through `usePathname`. */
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
 * The Firefly AI launcher while no window exists. It reads the dock placement (resize, wallet
 * presence) only while it is shown, and never loads the window's chunk until it is hovered,
 * focused or clicked.
 */
const ChatLauncherSlot = memo(function ChatLauncherSlot({
    onPlacement,
}: {
    /** Where the launcher stands, so the window opened from it can grow the launcher away from there. */
    onPlacement: (placement: DockLauncherPlacement | null) => void;
}) {
    const agent = useAgent();
    const segments = useSelectedLayoutSegments();
    const placement = useDockPlacement('chat', canMountFireflyWallet(agent, segments));
    const launcherPlacement = placement.type === 'launcher' ? placement : null;

    useEffect(() => {
        onPlacement(launcherPlacement);
    }, [launcherPlacement, onPlacement]);

    if (!launcherPlacement) return null;

    return (
        <DockContainer>
            <DockLauncher
                placement={launcherPlacement}
                label={t`Firefly AI`}
                onClick={openChatFromLauncher}
                onIntent={warmUpChatMiniPanel}
            >
                <FireflyAiIcon width={24} height={24} />
            </DockLauncher>
        </DockContainer>
    );
});

/** Mounted only while the window is open, so only then does the page load the window's chunk. */
const ChatMiniPanelSlot = memo(function ChatMiniPanelSlot({
    hasAccess,
    initialLauncherPlacement,
}: {
    hasAccess: boolean;
    initialLauncherPlacement: DockLauncherPlacement | null;
}) {
    const agent = useAgent();
    const segments = useSelectedLayoutSegments();
    const placement = useDockPlacement('chat', canMountFireflyWallet(agent, segments));
    // The clicked launcher stays in sight while the window's chunk loads and mounts; the window
    // then shows the same launcher and grows it away.
    const [isPanelMounted, setIsPanelMounted] = useState(false);
    const markPanelMounted = useCallback(() => setIsPanelMounted(true), []);

    // Signed out, chat disabled, or the account lost its AI access: the frame would show another
    // account's thread, or only the gate.
    useEffect(() => {
        if (!hasAccess) dismissChatCompanion();
    }, [hasAccess]);

    // Another Firefly account with AI access: the frame was loaded for the previous one, and its
    // thread and "my portfolio" answers would be theirs. Close it; reopening loads a fresh frame.
    const uid = useCurrentFireflyAccountUID();
    const uidRef = useRef(uid);
    useEffect(() => {
        const previous = uidRef.current;
        uidRef.current = uid;
        if (previous && uid && previous !== uid) dismissChatCompanion();
    }, [uid]);

    if (!hasAccess) return null;

    return (
        <>
            {!isPanelMounted && initialLauncherPlacement ? (
                <DockContainer>
                    <DockLauncher placement={initialLauncherPlacement} label={t`Firefly AI`} onClick={noop}>
                        <FireflyAiIcon width={24} height={24} />
                    </DockLauncher>
                </DockContainer>
            ) : null}
            <ChatMiniPanel
                placement={placement}
                initialLauncherPlacement={initialLauncherPlacement}
                onMinimize={minimizeChatCompanion}
                onRestore={restoreChatCompanion}
                onOpenFullChat={closeForFullChat}
                onMounted={markPanelMounted}
            />
        </>
    );
});

/**
 * Host of the docked Firefly AI window (`ChatMiniPanel`) and of its persistent launcher.
 * Expanded/minimized/closed lives in the dock store; the window has no Close button, and only the
 * host closes it (unmounting the frame), after which the launcher stands in for it again.
 *
 * The launcher shows to signed-in accounts with AI access (`useChatLauncherAccess`) wherever the
 * window could open, and opens it through `controllers/openChatMiniWindow.ts`, as the "Ask Firefly
 * AI" entries do. Only one chat may take an "Ask Firefly AI" handoff, so the window never runs on
 * the full chat (`/chat/**`, whose embed takes it): it closes there, below the floating-window
 * breakpoint (where it would be display:none but still live), and on pages without the iframe
 * bridge. Campaign pages are a fullscreen iframe; the dock sits outside that overlay's stacking
 * context, so the launcher and window are dismissed there too, unless `CAMPAIGN_DOCK_ENTRIES` turns
 * them on.
 */
export const ChatMiniPanelHost = memo(function ChatMiniPanelHost() {
    const pathname = usePathname();
    const dockState = useDockStore.use.companions().chat;
    const isWideEnough = useMediaQuery(FLOATING_WINDOW_MEDIA_QUERY, true);
    const hasAccess = useChatLauncherAccess();
    const canHost = useSyncExternalStore(subscribeToNothing, canHostFloatingWindow, canHostFloatingWindowOnServer);
    const isFullChat = isRoutePathname(pathname, PageRoute.Chat);
    const isHiddenOnCampaign = isCampaignDockEntryHidden(pathname, 'ai');
    const showLauncher = hasAccess && isWideEnough && canHost && !isFullChat && !isHiddenOnCampaign;
    // Last place of the closed window's launcher; the window takes it over when it opens.
    const [launcherPlacement, setLauncherPlacement] = useState<DockLauncherPlacement | null>(null);

    useEffect(() => {
        if (isFullChat) closeForFullChat();
        else if (!isWideEnough || !canHostFloatingWindow() || isHiddenOnCampaign) dismissChatCompanion();
    }, [isHiddenOnCampaign, isFullChat, isWideEnough, pathname]);

    // Registered in the dock even while the window is open, so the layout keeps the launcher's
    // place in the stack once the window closes again.
    useEffect(() => {
        setChatIdleLauncher(showLauncher);
    }, [showLauncher]);

    useEffect(
        () => () => {
            setChatIdleLauncher(false);
            dismissChatCompanion();
        },
        [],
    );

    if (dockState === 'closed') return showLauncher ? <ChatLauncherSlot onPlacement={setLauncherPlacement} /> : null;

    return <ChatMiniPanelSlot hasAccess={hasAccess} initialLauncherPlacement={launcherPlacement} />;
});
