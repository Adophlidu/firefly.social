'use client';

import { NetworkType, PageRoute, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { useUpdateEffect } from '@dimensiondev/hooks/useUpdateEffect';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { PinIcon } from '@dimensiondev/icons/PinIcon';
import { ReloadIcon } from '@dimensiondev/icons/ReloadIcon';
import { ShieldIcon } from '@dimensiondev/icons/ShieldIcon';
import { SubtractIcon } from '@dimensiondev/icons/SubtractIcon';
import { UnpinIcon } from '@dimensiondev/icons/UnpinIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { MenuButton as HeadlessMenuButton, MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import {
    type PointerEvent as ReactPointerEvent,
    type TransitionEvent as ReactTransitionEvent,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import type { Address } from 'viem';

import { FireflyWalletOpening } from '#/components/FireflyWalletOpening.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { writePerpsLayoutPreferences } from '#/components/Perps/perpsLayoutPreferences.js';
import { FIREFLY_WALLET_IFRAME_ID, FIREFLY_WALLET_IFRAME_SRC } from '#/constants/fireflyWallet.js';
import { usePathname } from '#/esm/navigation.js';
import { takeOrderPanelOpenedByTerminal } from '#/helpers/perpsOrderPanel.js';
import {
    markWalletOpenedByPredictionDetail,
    takeWalletOpenedByPredictionDetail,
} from '#/helpers/predictionEventWalletPanel.js';
import { reconnectPrivyWallet } from '#/helpers/reconnectPrivyWallet.js';
import {
    DOCK_ATTACH_MIN_WIDTH,
    DOCK_ATTACHED_WALLET_OFFSET,
    DOCK_EDGE_MARGIN,
    DOCK_PANEL_BOTTOM_OFFSET,
    DOCK_PANEL_WIDTH,
} from '#/helpers/resolveDockLayout.js';
import { DOCK_MOTION_MS, resolveDockWindowMotion } from '#/helpers/resolveDockMotion.js';
import {
    isPredictionEventDetailPath,
    isWalletDisabledPath as isWalletDisabledPathname,
    isWalletOnDemandPath as isWalletOnDemandPathname,
} from '#/helpers/walletDockPaths.js';
import { useAppKitAccounts } from '#/hooks/useAppKitAccounts.js';
import { useBridgeFrameRef } from '#/hooks/useBridgeFrameRef.js';
import { useDockPlacement, useDockViewportWidth, useSettledOpen } from '#/hooks/useDockLayout.js';
import { useIframeFocusTracker } from '#/hooks/useIframeFocusTracker.js';
import { useIsCreatedPrivyWallet } from '#/hooks/useIsCreatedPrivyWallet.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { usePrivyWallets } from '#/hooks/usePrivyWallets.js';
import { useResumePendingPrediction } from '#/hooks/useResumePendingPrediction.js';
import { captureFireflyWalletEvent } from '#/providers/telemetry/captureFireflyWalletEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useDockStore } from '#/store/useDockStore.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

// Auto-reload the crashed wallet iframe at most once per this window, so an iframe that keeps
// crashing on load can't trigger an infinite reload loop.
const AUTO_RELOAD_COOLDOWN = 10_000;
const MOBILE_WALLET_QUERY = '(max-width: 618px)';
const DRAWER_DISMISS_OFFSET = 96;
const DRAWER_DISMISS_VELOCITY = 0.5;
// Reload the wallet iframe when returning after the tab was backgrounded long enough for the
// cross-app AppKit/Privy connection to wedge — a soft refresh can't unwedge it.
const STANDBY_THRESHOLD = 180_000;
// A wallet-error landing this close after a manual Reload means the page it reloaded into is
// what crashes; restart the recovery reload from the wallet home instead of the same page.
const MANUAL_RELOAD_RECOVERY_WINDOW = 15_000;
// Soft-refresh bridge calls shouldn't hang the caller when the iframe is wedged.
const BRIDGE_REQUEST_TIMEOUT_MS = 4_000;

export function FireflyWallet() {
    const isLogin = useIsLoginFirefly();
    const isOpen = useGlobalState.use.fireflyWalletIsOpen();
    const isPerpsOrderFormOpen = useGlobalState.use.perpsOrderFormIsOpen();
    const { isCreatedPrivyWallet, isResolving: isResolvingPrivyWallet } = useIsCreatedPrivyWallet();
    const pathname = usePathname();
    useResumePendingPrediction(pathname);
    const isAuthorized = useFireflyWalletStore((state) => state.isAuthorized);
    const isConnected = useFireflyWalletStore((state) => state.isConnected);
    const setWallet = useFireflyWalletStore((state) => state.setWallet);
    const { updateFireflyWalletIsOpen, subscribeToWalletEvents } = useGlobalState();
    const { wallets: privyWallets } = usePrivyWallets();
    const appKitAccounts = useAppKitAccounts();
    const isMobile = useMediaQuery(MOBILE_WALLET_QUERY);
    const viewportWidth = useDockViewportWidth();
    const placement = useDockPlacement('wallet');
    const isDraggingDock = useDockStore.use.isDragging();
    const walletPanelRef = useRef<HTMLDivElement>(null);
    const iframeDomRef = useRef<HTMLIFrameElement>(null);
    const walletFrameRef = useBridgeFrameRef('wallet', iframeDomRef);
    const dragStartYRef = useRef<number | null>(null);
    const dragStartedAtRef = useRef(0);
    const shouldFocusDockOnMinimizeRef = useRef(false);

    useIframeFocusTracker('wallet', iframeDomRef, isOpen && !isMobile);

    // Track last desktop coordinates so the panel collapses in place above the Dock.
    const fallbackLeft = Math.max(DOCK_EDGE_MARGIN, viewportWidth - DOCK_EDGE_MARGIN - DOCK_PANEL_WIDTH);
    const [lastCoords, setLastCoords] = useState<{ left: number; bottom: number }>({
        left: fallbackLeft,
        bottom: DOCK_PANEL_BOTTOM_OFFSET,
    });
    if (placement.type === 'panel' && (placement.left !== lastCoords.left || placement.bottom !== lastCoords.bottom)) {
        setLastCoords({ left: placement.left, bottom: placement.bottom });
    }
    const desktopLeft = placement.type === 'panel' ? placement.left : isOpen ? fallbackLeft : lastCoords.left;
    const desktopBottom =
        placement.type === 'panel' ? placement.bottom : isOpen ? DOCK_PANEL_BOTTOM_OFFSET : lastCoords.bottom;

    // The wallet content lives in a cross-app iframe (apps/wallet) that can crash into its own
    // error boundary after the tab is idle. Collapse/expand only toggles opacity, so the crash
    // sticks. We reload the iframe to recover — but only when it actually crashed, tracked here.
    const hasWalletErrorRef = useRef(false);
    const lastReloadAtRef = useRef(0);
    const lastManualReloadAtRef = useRef(0);
    const hiddenAtRef = useRef(0);

    const handleRefresh = useCallback(() => {
        const iframe = document.getElementById(FIREFLY_WALLET_IFRAME_ID) as HTMLIFrameElement | null;
        // In production the wallet frame is cross-origin, so reassigning src reloads without
        // throwing a SecurityError on contentWindow.location.reload().
        if (iframe) {
            // Whatever the iframe was asked and has not answered dies with it; fail those callers now.
            iframeBridgeProvider.abortPendingRequests('[iframe-bridge] the wallet iframe was reloaded.');
            iframe.src = FIREFLY_WALLET_IFRAME_SRC;
        }
        // The reloaded wallet starts on its home page, and a document that is torn down cannot
        // report that it left the order form.
        useGlobalState.getState().updatePerpsOrderFormIsOpen(false);
        hasWalletErrorRef.current = false;
        lastReloadAtRef.current = Date.now();
    }, []);

    const handleManualReload = useCallback(() => {
        lastManualReloadAtRef.current = Date.now();
        handleRefresh();
    }, [handleRefresh]);

    const refreshWalletData = useCallback(() => {
        iframeBridgeProvider
            .request(
                IframeBridgeMethod.FIREFLY_WALLET_REFRESH,
                {},
                {
                    targetIframeId: FIREFLY_WALLET_IFRAME_ID,
                    timeoutMs: BRIDGE_REQUEST_TIMEOUT_MS,
                },
            )
            .catch(() => {});
    }, []);

    const autoReloadCrashedIframe = useCallback(() => {
        if (!hasWalletErrorRef.current) return;
        if (Date.now() - lastReloadAtRef.current < AUTO_RELOAD_COOLDOWN) return;
        handleRefresh();
    }, [handleRefresh]);

    const walletAccounts = useMemo(() => {
        const ethereum = new Map<string, Address>();
        const solana = new Map<string, string>();

        for (const account of appKitAccounts) {
            if (!account.address) continue;

            switch (account.network) {
                case NetworkType.Ethereum:
                    ethereum.set(account.address.toLowerCase(), account.address as Address);
                    break;
                case NetworkType.Solana:
                    solana.set(account.address, account.address);
                    break;
                default:
                    safeUnreachable(account.network);
            }
        }

        if (privyWallets.evm) ethereum.set(privyWallets.evm.toLowerCase(), privyWallets.evm);
        if (privyWallets.solana) solana.set(privyWallets.solana, privyWallets.solana);

        return {
            [NetworkType.Ethereum]: Array.from(ethereum.values()).map((address) => ({ address })),
            [NetworkType.Solana]: Array.from(solana.values()).map((address) => ({ address })),
        };
    }, [appKitAccounts, privyWallets]);

    useEffect(() => {
        if (!isAuthorized && !isConnected) return;

        setWallet(NetworkType.Ethereum, walletAccounts[NetworkType.Ethereum]);
        setWallet(NetworkType.Solana, walletAccounts[NetworkType.Solana]);
    }, [walletAccounts, isAuthorized, isConnected, setWallet]);

    // Reconnect from the host session so the wallet links even if iPad Safari suspended the closed iframe.
    useEffect(() => {
        if (!isLogin || !isCreatedPrivyWallet) return;
        void reconnectPrivyWallet();
    }, [isLogin, isCreatedPrivyWallet]);

    const isWalletDisabledPath = isWalletDisabledPathname(pathname);
    useUpdateEffect(() => {
        if (isWalletDisabledPath && isOpen) {
            updateFireflyWalletIsOpen(false);
        }
    }, [isWalletDisabledPath, isOpen, updateFireflyWalletIsOpen]);

    // The perps terminal and prediction detail pages auto-open the drawer on wide screens;
    // those auto-opened drawers close when leaving the page.
    const isPerpsPath = pathname.startsWith(PageRoute.Perpetuals);
    const isPredictionDetailPath = isPredictionEventDetailPath(pathname);
    // Signing out removes the wallet frame without a word from it.
    useEffect(() => {
        if (!isLogin) {
            markWalletOpenedByPredictionDetail(false);
            useGlobalState.getState().updatePerpsOrderFormIsOpen(false);
            updateFireflyWalletIsOpen(false);
        }
    }, [isLogin, updateFireflyWalletIsOpen]);
    useUpdateEffect(() => {
        if (!isPerpsPath && takeOrderPanelOpenedByTerminal()) updateFireflyWalletIsOpen(false);
    }, [isPerpsPath, updateFireflyWalletIsOpen]);
    useUpdateEffect(() => {
        if (!isPredictionDetailPath && takeWalletOpenedByPredictionDetail()) updateFireflyWalletIsOpen(false);
    }, [isPredictionDetailPath, updateFireflyWalletIsOpen]);

    const isWalletOnDemandPath = isWalletOnDemandPathname(pathname);
    useUpdateEffect(() => {
        if (isWalletOnDemandPath) updateFireflyWalletIsOpen(false);
    }, [isWalletOnDemandPath, updateFireflyWalletIsOpen]);

    useUpdateEffect(() => {
        if (isOpen) {
            captureFireflyWalletEvent(EventId.FIREFLY_WALLET_OPEN_SUCCESS, {
                wallet_address: privyWallets.evm ?? privyWallets.solana ?? '',
            });
        }
    }, [isOpen, privyWallets]);

    useEffect(() => {
        return subscribeToWalletEvents('wallet-error', () => {
            hasWalletErrorRef.current = true;
            if (isOpen && Date.now() - lastManualReloadAtRef.current < MANUAL_RELOAD_RECOVERY_WINDOW) {
                lastManualReloadAtRef.current = 0;
                iframeBridgeProvider
                    .request(IframeBridgeMethod.NAVIGATE, { path: '/' }, { targetIframeId: FIREFLY_WALLET_IFRAME_ID })
                    .catch(() => {});
            }
            if (isOpen && document.visibilityState === 'visible') {
                autoReloadCrashedIframe();
            }
        });
    }, [subscribeToWalletEvents, isOpen, autoReloadCrashedIframe]);

    useEffect(() => {
        const reloadIfCrashedOrStale = () => {
            if (document.visibilityState === 'hidden') {
                hiddenAtRef.current = Date.now();
                return;
            }
            if (document.visibilityState !== 'visible') return;

            if (isOpen) autoReloadCrashedIframe();

            if (Date.now() - lastReloadAtRef.current < AUTO_RELOAD_COOLDOWN) return;
            if (!hiddenAtRef.current) return;
            // A reload would drop a request the host is waiting on (a PIN prompt the user left to
            // look something up, say); the next return to the tab gets to refresh the iframe instead.
            if (useFireflyWalletStore.getState().pendingRequests > 0) return;
            if (Date.now() - hiddenAtRef.current >= STANDBY_THRESHOLD) {
                hiddenAtRef.current = 0;
                handleRefresh();
                void reconnectPrivyWallet();
            }
        };
        document.addEventListener('visibilitychange', reloadIfCrashedOrStale);
        window.addEventListener('focus', reloadIfCrashedOrStale);
        return () => {
            document.removeEventListener('visibilitychange', reloadIfCrashedOrStale);
            window.removeEventListener('focus', reloadIfCrashedOrStale);
        };
    }, [isOpen, autoReloadCrashedIframe, handleRefresh]);

    useUpdateEffect(() => {
        if (!isOpen) return;
        const hadCrashed = hasWalletErrorRef.current;
        autoReloadCrashedIframe();
        if (!hadCrashed) refreshWalletData();
    }, [isOpen, autoReloadCrashedIframe, refreshWalletData]);

    useEffect(() => {
        if (!isOpen || !isMobile) return;
        const previousOverflow = document.body.style.overflow;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') updateFireflyWalletIsOpen(false);
        };
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isMobile, isOpen, updateFireflyWalletIsOpen]);

    useEffect(() => {
        if (!shouldFocusDockOnMinimizeRef.current || isOpen) return;
        shouldFocusDockOnMinimizeRef.current = false;
        document.querySelector<HTMLButtonElement>('[data-dock-button="wallet"]')?.focus();
    }, [isOpen]);

    const resetDrawerPosition = useCallback(() => {
        dragStartYRef.current = null;
        const panel = walletPanelRef.current;
        if (!panel) return;
        if (!panel.style.translate) {
            panel.style.transition = '';
            return;
        }
        panel.style.transition = 'translate 200ms ease-out';
        panel.style.translate = '';
    }, []);

    const handleDrawerTransitionEnd = useCallback((event: ReactTransitionEvent<HTMLDivElement>) => {
        if (event.propertyName === 'translate') event.currentTarget.style.transition = '';
    }, []);

    const handleDrawerPointerDown = useCallback(
        (event: ReactPointerEvent<HTMLDivElement>) => {
            if (!isMobile || (event.target as HTMLElement).closest('button')) return;
            dragStartYRef.current = event.clientY;
            dragStartedAtRef.current = performance.now();
            event.currentTarget.setPointerCapture(event.pointerId);
            const panel = walletPanelRef.current;
            if (panel) panel.style.transition = 'none';
        },
        [isMobile],
    );

    const handleDrawerPointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
        const dragStartY = dragStartYRef.current;
        const panel = walletPanelRef.current;
        if (dragStartY === null || !panel) return;
        panel.style.translate = `0 ${Math.max(0, event.clientY - dragStartY)}px`;
    }, []);

    const handleDrawerPointerUp = useCallback(
        (event: ReactPointerEvent<HTMLDivElement>) => {
            const dragStartY = dragStartYRef.current;
            if (dragStartY === null) return;
            const offset = Math.max(0, event.clientY - dragStartY);
            const elapsed = Math.max(1, performance.now() - dragStartedAtRef.current);
            const shouldDismiss = offset >= DRAWER_DISMISS_OFFSET || offset / elapsed >= DRAWER_DISMISS_VELOCITY;
            if (!shouldDismiss) {
                resetDrawerPosition();
                return;
            }
            dragStartYRef.current = null;
            updateFireflyWalletIsOpen(false);
            requestAnimationFrame(() => {
                const panel = walletPanelRef.current;
                if (!panel) return;
                panel.style.transition = '';
                panel.style.translate = '';
            });
        },
        [resetDrawerPosition, updateFireflyWalletIsOpen],
    );

    const handleMinimizeDesktop = useCallback(() => {
        shouldFocusDockOnMinimizeRef.current = true;
        // On the perps terminal this is the trader closing the order panel.
        if (isPerpsPath) writePerpsLayoutPreferences({ orderPanelClosed: true });
        markWalletOpenedByPredictionDetail(false);
        useDockStore.getState().minimize('wallet');
    }, [isPerpsPath]);

    const handleFocusWallet = useCallback(() => {
        useDockStore.getState().focusPanel('wallet');
    }, []);

    const handleToggleAttach = useCallback(() => {
        useDockStore.getState().toggleWalletAttach();
    }, []);

    const canAttach = !isMobile && viewportWidth >= DOCK_ATTACH_MIN_WIDTH;
    const isAttached = canAttach && isOpen && placement.type === 'attached';
    // Remember whether the panel was attached when starting to close so it collapses cleanly in place.
    const [wasAttached, setWasAttached] = useState(isAttached);
    if (isOpen && wasAttached !== isAttached) setWasAttached(isAttached);

    const [wasOpen, setWasOpen] = useState(isOpen);
    const [isClosing, setIsClosing] = useState(false);
    if (wasOpen !== isOpen) {
        setWasOpen(isOpen);
        setIsClosing(!isOpen);
    }
    // Only animate desktop position/size transitions while already open (column shift or attach/detach);
    // opening snaps straight above the Dock so the drawer never flies horizontally across the screen.
    const animateDesktopPosition = useSettledOpen(isOpen);
    useEffect(() => {
        if (!isClosing) return;
        const timer = setTimeout(() => setIsClosing(false), DOCK_MOTION_MS);
        return () => clearTimeout(timer);
    }, [isClosing]);

    const attachedLeft = Math.max(
        DOCK_ATTACHED_WALLET_OFFSET,
        viewportWidth - DOCK_ATTACHED_WALLET_OFFSET - DOCK_PANEL_WIDTH,
    );
    const renderAsAttached = canAttach && (isOpen ? isAttached : wasAttached);
    const desktopMotion = !isMobile ? resolveDockWindowMotion(isOpen) : null;
    const desktopMaxHeight = `min(600px, calc(100dvh - var(--mobile-bottom-bar-height, 0px) - ${desktopBottom + DOCK_EDGE_MARGIN}px))`;

    if (isLogin && !isCreatedPrivyWallet && isOpen && isResolvingPrivyWallet) return <FireflyWalletOpening />;

    if (!isLogin || !isCreatedPrivyWallet) return null;

    return (
        <>
            {isOpen ? (
                <button
                    type="button"
                    aria-label={t`Close Firefly Wallet`}
                    className="fixed inset-0 z-40 hidden cursor-default bg-main/25 backdrop-blur-sm max-md:block"
                    onClick={() => updateFireflyWalletIsOpen(false)}
                />
            ) : null}
            <div
                style={{ transition: 'opacity 100ms ease, z-index 0s' }}
                // The perps terminal reserves a column only while the wallet pane is attached.
                data-wallet-dock={isOpen ? 'open' : 'closed'}
                data-wallet-attached={isOpen && isAttached ? '' : undefined}
                data-wallet-replaces-aside={isOpen && isAttached && isPredictionDetailPath ? '' : undefined}
                data-perps-order-form={isPerpsOrderFormOpen ? '' : undefined}
                className={cn(
                    'pointer-events-none fixed inset-x-0 bottom-0 h-0',
                    isOpen ? 'z-50' : isClosing ? 'z-[39]' : 'z-30',
                )}
            >
                <div
                    style={
                        !isMobile
                            ? renderAsAttached
                                ? {
                                      left: 0,
                                      bottom: `var(--wallet-dock-offset, ${DOCK_ATTACHED_WALLET_OFFSET}px)`,
                                      height: `var(--wallet-dock-height, calc(100dvh - ${DOCK_ATTACHED_WALLET_OFFSET * 2}px))`,
                                      transform: `translateX(${attachedLeft}px)`,
                                      transition: animateDesktopPosition
                                          ? `transform ${DOCK_MOTION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), bottom ${DOCK_MOTION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), height ${DOCK_MOTION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
                                          : 'none',
                                  }
                                : {
                                      left: 0,
                                      bottom: `calc(var(--mobile-bottom-bar-height, 0px) + ${desktopBottom}px)`,
                                      height: desktopMaxHeight,
                                      transform: `translateX(${desktopLeft}px)`,
                                      transition:
                                          !isDraggingDock && animateDesktopPosition
                                              ? `transform ${DOCK_MOTION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), bottom ${DOCK_MOTION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), height ${DOCK_MOTION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
                                              : 'none',
                                  }
                            : undefined
                    }
                    className="pointer-events-none absolute w-[385px] max-md:static max-md:w-auto"
                >
                    <div
                        ref={walletPanelRef}
                        data-dock-panel="wallet"
                        data-wallet-panel=""
                        role={isMobile ? 'dialog' : 'region'}
                        aria-label="Firefly Wallet"
                        aria-modal={isMobile || undefined}
                        aria-hidden={!isOpen || undefined}
                        inert={!isOpen}
                        onTransitionEnd={handleDrawerTransitionEnd}
                        onPointerDownCapture={handleFocusWallet}
                        onFocusCapture={handleFocusWallet}
                        style={
                            desktopMotion
                                ? { ...desktopMotion.shell, pointerEvents: isOpen ? 'auto' : 'none' }
                                : undefined
                        }
                        className={cn(
                            'pointer-events-auto absolute inset-0 origin-bottom overflow-hidden rounded-xl border border-line bg-lightBottom bg-bottom pt-14 text-main shadow-lg dark:bg-darkBottom max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:h-[min(76dvh,680px)] max-md:max-h-[calc(100dvh-24px)] max-md:w-full max-md:max-w-none max-md:origin-bottom max-md:rounded-b-none max-md:rounded-t-2xl max-md:border-x-0 max-md:border-b-0 max-md:pb-[env(safe-area-inset-bottom)] max-md:pt-8 max-md:duration-300',
                            {
                                'max-md:pointer-events-none max-md:translate-y-full max-md:opacity-0': !isOpen,
                            },
                        )}
                    >
                        <div
                            data-festive="wallet-dock-bar"
                            className="absolute left-0 top-0 flex h-8 w-full touch-none items-center justify-center bg-lightBottom dark:bg-darkBottom md:h-14 md:justify-between md:whitespace-nowrap md:border-b md:border-b-line md:px-5"
                            onPointerDown={handleDrawerPointerDown}
                            onPointerMove={handleDrawerPointerMove}
                            onPointerUp={handleDrawerPointerUp}
                            onPointerCancel={resetDrawerPosition}
                        >
                            <span aria-hidden className="h-1 w-10 rounded-full bg-secondaryLine md:hidden" />
                            <div className="hidden items-center text-medium font-medium md:flex">
                                <WalletIcon width={21} height={18} className="mr-2" />
                                <Trans>Firefly Wallets</Trans>
                            </div>
                            <div className="hidden items-center gap-2 md:flex">
                                {isOpen ? (
                                    <MoreActionMenu
                                        loginRequired={false}
                                        className="relative"
                                        menuOnClick={(e) => e.stopPropagation()}
                                        menuButton={
                                            <Tooltip content={<Trans>More</Trans>} placement="top">
                                                <HeadlessMenuButton
                                                    aria-label={t`More`}
                                                    className="flex size-8 cursor-pointer items-center justify-center rounded-full text-main transition-colors hover:bg-lightBg active:bg-lightBg"
                                                >
                                                    <MoreIcon width={20} height={20} />
                                                </HeadlessMenuButton>
                                            </Tooltip>
                                        }
                                    >
                                        <MenuGroup className="z-50">
                                            <MenuItem>
                                                {({ close }) => (
                                                    <MenuButton
                                                        onClick={() => {
                                                            close();
                                                            handleManualReload();
                                                        }}
                                                    >
                                                        <ReloadIcon width={15.75} height={18.783} />
                                                        <span className="font-bold leading-[22px] text-main">
                                                            <Trans>Reload</Trans>
                                                        </span>
                                                    </MenuButton>
                                                )}
                                            </MenuItem>
                                            <MenuItem>
                                                {({ close }) => (
                                                    <MenuButton
                                                        onClick={() => {
                                                            close();
                                                            iframeBridgeProvider.request(
                                                                IframeBridgeMethod.NAVIGATE,
                                                                { path: '/connecting-wallets' },
                                                                { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
                                                            );
                                                        }}
                                                    >
                                                        <WalletIcon width={18.375} height={15.75} />
                                                        <span className="font-bold leading-[22px] text-main">
                                                            <Trans>Connecting Wallets</Trans>
                                                        </span>
                                                    </MenuButton>
                                                )}
                                            </MenuItem>
                                            {envs.external.NEXT_PUBLIC_PIN_CODE === STATUS.Enabled ? (
                                                <MenuItem>
                                                    {({ close }) => (
                                                        <MenuButton
                                                            onClick={() => {
                                                                close();
                                                                iframeBridgeProvider.request(
                                                                    IframeBridgeMethod.NAVIGATE,
                                                                    { path: '/security' },
                                                                    { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
                                                                );
                                                            }}
                                                        >
                                                            <ShieldIcon
                                                                variant="filled"
                                                                width={18}
                                                                height={18}
                                                                className="-scale-x-100"
                                                            />
                                                            <span className="font-bold leading-[22px] text-main">
                                                                <Trans>Security & Privacy</Trans>
                                                            </span>
                                                        </MenuButton>
                                                    )}
                                                </MenuItem>
                                            ) : null}
                                        </MenuGroup>
                                    </MoreActionMenu>
                                ) : null}
                                {canAttach && isOpen ? (
                                    <IconButton
                                        icon={isAttached ? UnpinIcon : PinIcon}
                                        label={isAttached ? t`Detach wallet` : t`Attach to side`}
                                        size="md"
                                        shape="circle"
                                        data-wallet-attach-toggle=""
                                        onClick={handleToggleAttach}
                                    />
                                ) : null}
                                <IconButton
                                    icon={SubtractIcon}
                                    label={t`Minimize`}
                                    size="md"
                                    shape="circle"
                                    onClick={handleMinimizeDesktop}
                                />
                            </div>
                        </div>
                        <iframe
                            ref={walletFrameRef}
                            id={FIREFLY_WALLET_IFRAME_ID}
                            title="Firefly Wallet"
                            tabIndex={isOpen ? 0 : -1}
                            src={FIREFLY_WALLET_IFRAME_SRC}
                            className={cn('size-full duration-100', {
                                'opacity-0': !isOpen,
                                'pointer-events-none': isDraggingDock,
                            })}
                            style={desktopMotion?.content}
                        />
                    </div>
                </div>
            </div>
        </>
    );
}
