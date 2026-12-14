'use client';

import { PageRoute } from '@dimensiondev/enums';
import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { useSelectedLayoutSegments } from 'next/navigation.js';
import { memo, useCallback, useEffect, useRef } from 'react';

import { useAgent } from '#/components/AgentProvider.js';
import { FloatingDock } from '#/components/FloatingDock.js';
import { writePerpsLayoutPreferences } from '#/components/Perps/perpsLayoutPreferences.js';
import { openChatMiniWindow } from '#/controllers/openChatMiniWindow.js';
import { usePathname } from '#/esm/navigation.js';
import { FLOATING_WINDOW_MEDIA_QUERY } from '#/helpers/canHostFloatingWindow.js';
import { canMountFireflyWallet } from '#/helpers/canMountFireflyWallet.js';
import { markWalletOpenedByPredictionDetail } from '#/helpers/predictionEventWalletPanel.js';
import { DOCK_ATTACHED_WALLET_RESERVED_WIDTH } from '#/helpers/resolveDockLayout.js';
import { isWalletAttachDefaultPath } from '#/helpers/walletDockPaths.js';
import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';
import { useDockSidebarRight, useDockViewportWidth, useIsWalletAttached } from '#/hooks/useDockLayout.js';
import { useOpenContextualFireflyWallet } from '#/hooks/useOpenContextualFireflyWallet.js';
import { useWalletDockPresence } from '#/hooks/useWalletDockPresence.js';
import { connectWalletDockSync, useDockStore } from '#/store/useDockStore.js';

/**
 * Coordinates the global Floating Dock capsule, wallet open-state sync, per-route wallet attach
 * defaults, and viewport resize degradation (< 1200px drops to 1 active panel, keeping the most
 * recently focused window).
 */
export const FloatingDockHost = memo(function FloatingDockHost() {
    const agent = useAgent();
    const pathname = usePathname();
    const segments = useSelectedLayoutSegments();
    const isWideEnough = useMediaQuery(FLOATING_WINDOW_MEDIA_QUERY, true);
    const viewportWidth = useDockViewportWidth();
    const sidebarRight = useDockSidebarRight(viewportWidth, pathname);
    const isWalletAttached = useIsWalletAttached();

    const isWalletMountable = canMountFireflyWallet(agent, segments);
    const walletPresence = useWalletDockPresence(isWalletMountable);
    const handleOpenContextualWallet = useOpenContextualFireflyWallet();

    const availableSlots = useDockStore.use.availableSlots();
    const expandedOrder = useDockStore.use.expandedOrder();
    const chatBadge = useDockStore.use.chatBadge();
    const dmChip = useDockStore.use.dmChip();
    const chatWarmUp = useDockStore.use.chatWarmUp();
    const setSlotAvailable = useDockStore.use.setSlotAvailable();
    const setWalletAttachDefault = useDockStore.use.setWalletAttachDefault();

    // Keep external wallet triggers (Swap, Portfolio, Perps, Predictions, IframeBridge) coordinated
    // with the dock store's multi-panel rules.
    useEffect(() => connectWalletDockSync(), []);

    // Perps & Prediction market detail pages default Firefly Wallet to attached on the far right.
    const isAttachDefault = isWalletAttachDefaultPath(pathname);
    useEffect(() => {
        setWalletAttachDefault(isAttachDefault);
    }, [isAttachDefault, setWalletAttachDefault]);

    // Register Wallet slot availability for the unified dock capsule.
    const showWallet = isWideEnough && walletPresence.isSlotVisible;
    useEffect(() => {
        setSlotAvailable('wallet', showWallet);
    }, [setSlotAvailable, showWallet]);

    useEffect(() => () => setSlotAvailable('wallet', false), [setSlotAvailable]);

    // Clear any ghost `'wallet'` panel state when signed out, missing a Privy wallet, or on routes
    // where the wallet cannot mount (`(whiteboard)`, native webview, disabled paths).
    useEffect(() => {
        if (!walletPresence.isPresent) {
            useDockStore.getState().close('wallet');
        }
    }, [walletPresence.isPresent]);

    // Switching Firefly accounts closes any open/minimized wallet state from the previous session.
    const uid = useCurrentFireflyAccountUID();
    const uidRef = useRef(uid);
    useEffect(() => {
        if (uidRef.current === uid) return;
        uidRef.current = uid;
        useDockStore.getState().close('wallet');
    }, [uid]);

    // Resize dynamic downgrade: when shrinking below 1200px, keep the most recently focused panel.
    useEffect(() => {
        if (viewportWidth <= 0) return;
        useDockStore.getState().enforceViewportLimit(viewportWidth);
    }, [viewportWidth]);

    const handleToggleWallet = useCallback(() => {
        const dock = useDockStore.getState();
        if (dock.panels.wallet === 'expanded') {
            if (pathname.startsWith(PageRoute.Perpetuals)) {
                writePerpsLayoutPreferences({ orderPanelClosed: true });
            }
            markWalletOpenedByPredictionDetail(false);
            dock.minimize('wallet');
            return;
        }
        void handleOpenContextualWallet();
    }, [handleOpenContextualWallet, pathname]);

    const handleToggleChat = useCallback(() => {
        const dock = useDockStore.getState();
        if (dock.panels.chat === 'expanded') {
            dock.minimize('chat');
            return;
        }
        openChatMiniWindow();
    }, []);

    const handleToggleGroupChat = useCallback(() => {
        useDockStore.getState().toggle('groupChat');
    }, []);

    const handleToggleDm = useCallback(() => {
        useDockStore.getState().toggle('dm');
    }, []);

    if (!isWideEnough) return null;

    return (
        <FloatingDock
            viewportWidth={viewportWidth}
            sidebarRight={sidebarRight}
            attachedRightWidth={isWalletAttached ? DOCK_ATTACHED_WALLET_RESERVED_WIDTH : 0}
            showWallet={availableSlots.wallet}
            showChat={availableSlots.chat}
            showGroupChat={availableSlots.groupChat}
            dmChip={dmChip}
            expandedIds={expandedOrder}
            chatBadge={chatBadge}
            onToggleWallet={handleToggleWallet}
            onToggleChat={handleToggleChat}
            onChatIntent={chatWarmUp ?? undefined}
            onToggleGroupChat={handleToggleGroupChat}
            onToggleDm={handleToggleDm}
        />
    );
});
