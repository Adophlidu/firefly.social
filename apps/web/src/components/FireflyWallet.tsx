'use client';

import { NetworkType, STATUS, WalletSource } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { useUpdateEffect } from '@dimensiondev/hooks/useUpdateEffect';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { ReloadIcon } from '@dimensiondev/icons/ReloadIcon';
import { ShieldIcon } from '@dimensiondev/icons/ShieldIcon';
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
import { FIREFLY_WALLET_IFRAME_ID, FIREFLY_WALLET_IFRAME_SRC } from '#/constants/fireflyWallet.js';
import { usePathname } from '#/esm/navigation.js';
import { reconnectPrivyWallet } from '#/helpers/reconnectPrivyWallet.js';
import { DOCK_LG_BREAKPOINT } from '#/helpers/resolveDockLayout.js';
import {
    DOCK_MOTION_MS,
    type DockMotionTarget,
    resolveDockLauncherMotion,
    resolveDockWindowMotion,
} from '#/helpers/resolveDockMotion.js';
import {
    isWalletDisabledPath as isWalletDisabledPathname,
    isWalletFabOnlyPath,
    isWalletOnDemandPath as isWalletOnDemandPathname,
} from '#/helpers/walletDockPaths.js';
import { useAllConnections } from '#/hooks/useAllConnections.js';
import { useAppKitAccounts } from '#/hooks/useAppKitAccounts.js';
import { useBridgeFrameRef } from '#/hooks/useBridgeFrameRef.js';
import { useIsCreatedPrivyWallet } from '#/hooks/useIsCreatedPrivyWallet.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useOpenContextualFireflyWallet } from '#/hooks/useOpenContextualFireflyWallet.js';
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
/** The drawer is a docked window (not the bottom sheet) from Tailwind's `md` up. */
const DOCKED_WALLET_QUERY = '(min-width: 768px)';
const LG_WALLET_QUERY = `(min-width: ${DOCK_LG_BREAKPOINT}px)`;
/** The floating button, as `resolveDockMotion` sees it: column 0's corner, 16px off the bottom. */
const WALLET_BUTTON_TARGET: DockMotionTarget = {
    type: 'launcher',
    panelOffset: 0,
    right: 0,
    bottom: 16,
    panelHeight: '600px',
};
const DRAWER_DISMISS_OFFSET = 96;
const DRAWER_DISMISS_VELOCITY = 0.5;
// Reload the wallet iframe when returning after the tab was backgrounded long enough for the
// cross-app AppKit/Privy connection to wedge — a soft refresh can't unwedge it (see FW-7975).
const STANDBY_THRESHOLD = 180_000;
// A wallet-error landing this close after a manual Reload means the page it reloaded into is
// what crashes; restart the recovery reload from the wallet home instead of the same page.
const MANUAL_RELOAD_RECOVERY_WINDOW = 15_000;
// Soft-refresh bridge calls shouldn't hang the caller when the iframe is wedged.
const BRIDGE_REQUEST_TIMEOUT_MS = 4_000;

export function FireflyWallet() {
    const isLogin = useIsLoginFirefly();
    const isOpen = useGlobalState.use.fireflyWalletIsOpen();
    const { isCreatedPrivyWallet, isResolving: isResolvingPrivyWallet } = useIsCreatedPrivyWallet();
    const pathname = usePathname();
    useResumePendingPrediction(pathname);
    const isAuthorized = useFireflyWalletStore((state) => state.isAuthorized);
    const isConnected = useFireflyWalletStore((state) => state.isConnected);
    const setWallet = useFireflyWalletStore((state) => state.setWallet);
    const { updateFireflyWalletIsOpen, subscribeToWalletEvents } = useGlobalState();
    const allConnectionsQuery = useAllConnections();
    const appKitAccounts = useAppKitAccounts();
    const isMobile = useMediaQuery(MOBILE_WALLET_QUERY);
    const isDocked = useMediaQuery(DOCKED_WALLET_QUERY);
    const isLg = useMediaQuery(LG_WALLET_QUERY);
    const walletPanelRef = useRef<HTMLDivElement>(null);
    const walletFrameRef = useBridgeFrameRef('wallet');
    const dragStartYRef = useRef<number | null>(null);
    const dragStartedAtRef = useRef(0);

    // The wallet content lives in a cross-app iframe (apps/wallet) that can crash into its own
    // error boundary after the tab is idle. Collapse/expand only toggles opacity, so the crash
    // sticks. We reload the iframe to recover — but only when it actually crashed, tracked here.
    const hasWalletErrorRef = useRef(false);
    const lastReloadAtRef = useRef(0);
    // Timestamp of the last user-triggered (menu) reload; distinguishes "the page we
    // reloaded into crashes" from background crashes (FW-8181 reload-fallback-to-home).
    const lastManualReloadAtRef = useRef(0);
    // Timestamp the tab was last hidden; consumed by the standby-reload branch on visibilitychange.
    const hiddenAtRef = useRef(0);

    const handleRefresh = useCallback(() => {
        const iframe = document.getElementById(FIREFLY_WALLET_IFRAME_ID) as HTMLIFrameElement | null;
        // In production the wallet frame is cross-origin (it ends up on its own deployment
        // domain), so contentWindow.location.reload() throws a SecurityError there. Reassigning
        // src reloads the frame without touching its window.
        if (iframe) iframe.src = FIREFLY_WALLET_IFRAME_SRC;
        hasWalletErrorRef.current = false;
        lastReloadAtRef.current = Date.now();
    }, []);

    const handleManualReload = useCallback(() => {
        lastManualReloadAtRef.current = Date.now();
        handleRefresh();
    }, [handleRefresh]);

    // FW-8181: soft data refresh — the wallet answers by invalidating all its queries.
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

    // Reload the iframe only if it has crashed and we are outside the cooldown window.
    const autoReloadCrashedIframe = useCallback(() => {
        if (!hasWalletErrorRef.current) return;
        if (Date.now() - lastReloadAtRef.current < AUTO_RELOAD_COOLDOWN) return;
        handleRefresh();
    }, [handleRefresh]);

    const privyConnections = useMemo(() => {
        if (!allConnectionsQuery.data) return [];
        const { connected } = allConnectionsQuery.data;
        return connected.filter((connection) => connection.source === WalletSource.Privy);
    }, [allConnectionsQuery.data]);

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

        for (const connection of privyConnections) {
            switch (connection.platform) {
                case 'eth':
                    ethereum.set(connection.address.toLowerCase(), connection.address as Address);
                    break;
                case 'solana':
                    solana.set(connection.address, connection.address);
                    break;
                default:
                    safeUnreachable(connection.platform);
            }
        }

        return {
            [NetworkType.Ethereum]: Array.from(ethereum.values()).map((address) => ({ address })),
            [NetworkType.Solana]: Array.from(solana.values()).map((address) => ({ address })),
        };
    }, [appKitAccounts, privyConnections]);

    // The accounts come from host-side data (appkit + backend privyConnections), so they
    // are ready as soon as either the iframe bridge authorized or the host reconnected
    // on its own — no bridge message required.
    useEffect(() => {
        if (!isAuthorized && !isConnected) return;

        setWallet(NetworkType.Ethereum, walletAccounts[NetworkType.Ethereum]);
        setWallet(NetworkType.Solana, walletAccounts[NetworkType.Solana]);
    }, [walletAccounts, isAuthorized, isConnected, setWallet]);

    // The iframe's FIREFLY_WALLET_AUTHORIZED is not the only trigger: reconnect from
    // the host's own session so the wallet links even if the iframe never reports —
    // iPad Safari suspends the closed, scale(0)-hidden iframe.
    useEffect(() => {
        if (!isLogin || !isCreatedPrivyWallet) return;
        void reconnectPrivyWallet();
    }, [isLogin, isCreatedPrivyWallet]);

    const isWalletDisabledPath = isWalletDisabledPathname(pathname);
    // These paths collapse the closed drawer to a FAB instead of peeking a 56px header bar.
    const isFabOnlyPath = isWalletFabOnlyPath(pathname);

    useUpdateEffect(() => {
        if (isWalletDisabledPath && isOpen) {
            updateFireflyWalletIsOpen(false);
        }
    }, [isWalletDisabledPath, isOpen, updateFireflyWalletIsOpen]);

    // These pages hide the closed wallet like a disabled path, but may open it on demand: a perps
    // card on chat opens the order form, CS2 My Rewards opens the reward history (FW-8430, FW-8437).
    // So the wallet closes on arrival only, not whenever it opens.
    const isWalletOnDemandPath = isWalletOnDemandPathname(pathname);
    useUpdateEffect(() => {
        if (isWalletOnDemandPath) updateFireflyWalletIsOpen(false);
    }, [isWalletOnDemandPath, updateFireflyWalletIsOpen]);

    useUpdateEffect(() => {
        if (isOpen) {
            captureFireflyWalletEvent(EventId.FIREFLY_WALLET_OPEN_SUCCESS, {
                wallet_address: privyConnections[0]?.address ?? '',
            });
        }
    }, [isOpen, privyConnections]);

    // The iframe (apps/wallet) reports a crash via the bridge (see GlobalError.tsx). Mark it, and if
    // the crash was triggered by returning to the tab (e.g. refetch-on-focus), the focus handler
    // below already ran before the crash — so reload right away when we're visible and expanded.
    useEffect(() => {
        return subscribeToWalletEvents('wallet-error', () => {
            hasWalletErrorRef.current = true;
            // FW-8181: crashing right after a manual Reload usually means the reloaded page
            // itself is the problem — restart from the wallet home before the recovery reload.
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

    // Case 1: reload the iframe when the page regains focus/visibility — either because it crashed
    // (only when expanded) or because the tab was backgrounded past STANDBY_THRESHOLD and the
    // cross-app AppKit/Privy connection wedged on standby. The iframe is always mounted once
    // rendered, so the standby branch fires regardless of isOpen to pre-warm a fresh state.
    useEffect(() => {
        const reloadIfCrashedOrStale = () => {
            if (document.visibilityState === 'hidden') {
                hiddenAtRef.current = Date.now(); // record hide time regardless of isOpen
                return;
            }
            if (document.visibilityState !== 'visible') return;

            // existing crash recovery — unchanged behavior
            if (isOpen) autoReloadCrashedIframe();

            // standby recovery — shares lastReloadAtRef + cooldown with the crash path so the two
            // can't double-fire on the same return
            if (Date.now() - lastReloadAtRef.current < AUTO_RELOAD_COOLDOWN) return;
            if (!hiddenAtRef.current) return;
            if (Date.now() - hiddenAtRef.current >= STANDBY_THRESHOLD) {
                hiddenAtRef.current = 0; // consume — prevents re-fire on a later focus
                handleRefresh(); // sets lastReloadAtRef + resets hasWalletErrorRef
                void reconnectPrivyWallet(); // recover host-side AppKit drift too
            }
        };
        document.addEventListener('visibilitychange', reloadIfCrashedOrStale);
        window.addEventListener('focus', reloadIfCrashedOrStale);
        return () => {
            document.removeEventListener('visibilitychange', reloadIfCrashedOrStale);
            window.removeEventListener('focus', reloadIfCrashedOrStale);
        };
    }, [isOpen, autoReloadCrashedIframe, handleRefresh]);

    // Case 2: wallet was collapsed while crashed — reload the iframe when it is expanded again.
    // FW-8181: a clean re-expand triggers a soft data refresh instead (skip when the crash
    // branch fires, which already rebuilds the whole iframe).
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

    const handleOpenWallet = useOpenContextualFireflyWallet();

    // Where the closed drawer shows its floating button as a docked window (FAB-only pages, and
    // every page below `lg`), it collapses into that button and expands out of it, like the
    // Firefly AI and DM windows into their launchers (`resolveDockMotion`). The peek bar and the
    // mobile bottom sheet keep their slide, from the classes below.
    const collapsesIntoButton = isDocked && (isFabOnlyPath || !isLg);
    const dockCompanions = useDockStore.use.companions();
    const hasExpandedCompanion = Object.values(dockCompanions).includes('expanded');
    // True for the length of the drawer's close motion.
    const [wasOpen, setWasOpen] = useState(isOpen);
    const [isClosing, setIsClosing] = useState(false);
    if (wasOpen !== isOpen) {
        setWasOpen(isOpen);
        setIsClosing(!isOpen);
    }
    useEffect(() => {
        if (!isClosing) return;
        const timer = setTimeout(() => setIsClosing(false), DOCK_MOTION_MS);
        return () => clearTimeout(timer);
    }, [isClosing]);
    const drawerMotion = collapsesIntoButton ? resolveDockWindowMotion(isOpen, WALLET_BUTTON_TARGET) : null;
    const buttonMotion = collapsesIntoButton ? resolveDockLauncherMotion(0, 0, !isOpen).button : null;

    // Asked to open before the page knows the wallet exists (a `?trade=` link, a click right after
    // load): show the drawer as opening, so the wait is not a blank page. The real drawer, and
    // the iframe with it, mounts once the wallet lookup settles.
    if (isLogin && !isCreatedPrivyWallet && isOpen && isResolvingPrivyWallet) return <FireflyWalletOpening />;

    if (!isLogin || !isCreatedPrivyWallet) return null;

    return (
        <>
            {isOpen ? (
                <button
                    type="button"
                    aria-label="Close Firefly Wallet"
                    className="fixed inset-0 z-40 hidden cursor-default bg-main/25 backdrop-blur-sm max-md:block"
                    onClick={() => updateFireflyWalletIsOpen(false)}
                />
            ) : null}
            <div
                // The layer switches at once, never eased through the values in between.
                style={{ transition: 'all 100ms ease, z-index 0s' }}
                className={cn(
                    'fixed bottom-0 left-1/2 h-0 w-full max-w-[1265px] -translate-x-1/2 duration-100',
                    // While a closing drawer is still moving it sits at the dock's own z-39: mounted
                    // after the dock, it paints over the launchers gliding back, and stays below
                    // modals (z-40) opened in the same click (the composer closes the wallet). An
                    // expanded dock window about to take column 0 slides over it instead, so then
                    // it goes straight to z-30 with its button coming back underneath.
                    isOpen ? 'z-50' : isClosing && !hasExpandedCompanion ? 'z-[39]' : 'z-30',
                    {
                        'pointer-events-none translate-y-full opacity-0':
                            (isWalletDisabledPath || isWalletOnDemandPath) && !isOpen,
                    },
                )}
            >
                <div
                    ref={walletPanelRef}
                    role={isMobile ? 'dialog' : undefined}
                    aria-label={isMobile ? 'Firefly Wallet' : undefined}
                    aria-modal={isMobile || undefined}
                    aria-hidden={isMobile ? !isOpen : undefined}
                    onTransitionEnd={handleDrawerTransitionEnd}
                    // Collapsed into its button it is invisible, yet its title-bar buttons stayed
                    // in the tab order (a 3px "Open Firefly Wallet" stop beside the real button).
                    inert={!isOpen && collapsesIntoButton}
                    style={
                        drawerMotion ? { ...drawerMotion.shell, pointerEvents: isOpen ? undefined : 'none' } : undefined
                    }
                    className={cn(
                        'absolute bottom-0 right-4 z-50 size-[calc(100%-32px)] h-[600px] max-w-[385px] origin-bottom-right overflow-hidden rounded-xl border border-line bg-lightBottom bg-bottom pt-14 text-main shadow-lg duration-300 dark:bg-darkBottom max-md:fixed max-md:inset-x-0 max-md:h-[min(76dvh,680px)] max-md:max-h-[calc(100dvh-24px)] max-md:w-full max-md:max-w-none max-md:origin-bottom max-md:rounded-b-none max-md:rounded-t-2xl max-md:border-x-0 max-md:border-b-0 max-md:pb-[env(safe-area-inset-bottom)] max-md:pt-16 lg:right-0',
                        {
                            // Hidden by translation at every width, never scale(0): iOS WebKit
                            // suspends iframes composited at zero scale (iPad band).
                            'pointer-events-none translate-y-full opacity-0': !isOpen && isFabOnlyPath,
                            'translate-y-[calc(100%-56px)] max-lg:translate-y-full max-lg:opacity-0':
                                !isOpen && !isFabOnlyPath,
                        },
                    )}
                >
                    <div
                        className="absolute left-0 top-0 flex h-14 w-full touch-none items-center justify-between whitespace-nowrap border-b border-b-line bg-lightBottom px-5 dark:bg-darkBottom max-md:h-16 max-md:pt-2"
                        onPointerDown={handleDrawerPointerDown}
                        onPointerMove={handleDrawerPointerMove}
                        onPointerUp={handleDrawerPointerUp}
                        onPointerCancel={resetDrawerPosition}
                        onClick={() => {
                            if (!isOpen) void handleOpenWallet();
                        }}
                    >
                        <span
                            aria-hidden
                            className="absolute left-1/2 top-2 hidden h-1 w-10 -translate-x-1/2 rounded-full bg-secondaryLine max-md:block"
                        />
                        <div className="flex items-center text-medium font-medium">
                            <WalletIcon width={21} height={18} className="mr-2" />
                            <Trans>Firefly Wallets</Trans>
                        </div>
                        <div className="flex items-center gap-2">
                            {isOpen ? (
                                <MoreActionMenu
                                    loginRequired={false}
                                    className="relative"
                                    menuOnClick={(e) => e.stopPropagation()}
                                    menuButton={
                                        <Tooltip content={<Trans>More</Trans>} placement="top">
                                            <HeadlessMenuButton
                                                aria-label={t`More`}
                                                className="flex size-8 cursor-pointer items-center justify-center rounded-full border border-secondaryLine bg-bg text-main max-md:size-10"
                                            >
                                                <MoreIcon width={20} height={20} />
                                            </HeadlessMenuButton>
                                        </Tooltip>
                                    }
                                >
                                    {/* z-50 keeps the panel above the open wallet drawer (also z-50) */}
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
                            {/* ClickableButton stops propagation: the peek header's onClick is also an
                                open trigger, so one click would otherwise navigate twice. */}
                            <IconButton
                                icon={ChevronDownIcon}
                                label={isOpen ? t`Close Firefly Wallet` : t`Open Firefly Wallet`}
                                size="md"
                                shape="circle"
                                iconProps={{ className: cn({ 'rotate-180': !isOpen }) }}
                                className="border border-secondaryLine bg-bg max-md:size-10"
                                onClick={() => {
                                    if (isOpen) updateFireflyWalletIsOpen(false);
                                    else void handleOpenWallet();
                                }}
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
                        })}
                        style={drawerMotion?.content}
                    />
                </div>
                <button
                    type="button"
                    aria-label="Open Firefly Wallet"
                    className={cn(
                        'absolute right-4 z-50 flex size-12 origin-bottom-right items-center justify-center rounded-2xl bg-lightBg text-main shadow-lg duration-150 lg:right-0',
                        // Above a page's fixed bottom action bar, if it has one (useMobileBottomBarInset).
                        'bottom-[calc(var(--mobile-bottom-bar-height,0px)+1rem)]',
                        isOpen ? 'pointer-events-none scale-[3] opacity-0' : 'cursor-pointer',
                        // Pages with the mobile tab bar open the wallet from its Wallet tab instead.
                        'max-md:[body:has([data-mobile-tab-bar])_&]:hidden',
                        { 'lg:hidden': !isFabOnlyPath },
                    )}
                    // Docked, it hands over to the drawer growing out of it instead of growing away.
                    style={buttonMotion ? { ...buttonMotion, transform: 'none' } : undefined}
                    onClick={() => void handleOpenWallet()}
                >
                    <WalletIcon width={24} height={20.6} />
                </button>
            </div>
        </>
    );
}
