'use client';

import { NetworkType, PageRoute, STATUS, WalletSource } from '@dimensiondev/enums';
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
import { usePathname } from 'next/navigation.js';
import {
    type PointerEvent as ReactPointerEvent,
    type TransitionEvent as ReactTransitionEvent,
    useCallback,
    useEffect,
    useMemo,
    useRef,
} from 'react';
import type { Address } from 'viem';

import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { FIREFLY_WALLET_IFRAME_ID, FIREFLY_WALLET_IFRAME_SRC } from '#/constants/fireflyWallet.js';
import {
    getContextualWalletPathForPathname,
    getRegisteredContextualWalletPath,
} from '#/helpers/contextualWalletPath.js';
import { reconnectPrivyWallet } from '#/helpers/reconnectPrivyWallet.js';
import { waitForAuthorization } from '#/helpers/waitForPrivyAuthorization.js';
import { useAllConnections } from '#/hooks/useAllConnections.js';
import { useAppKitAccounts } from '#/hooks/useAppKitAccounts.js';
import { useBridgeFrameRef } from '#/hooks/useBridgeFrameRef.js';
import { useIsCreatedPrivyWallet } from '#/hooks/useIsCreatedPrivyWallet.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useOpenFireflyWallet } from '#/hooks/useOpenFireflyWallet.js';
import { useResumePendingPrediction } from '#/hooks/useResumePendingPrediction.js';
import { captureFireflyWalletEvent } from '#/providers/telemetry/captureFireflyWalletEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

// Auto-reload the crashed wallet iframe at most once per this window, so an iframe that keeps
// crashing on load can't trigger an infinite reload loop.
const AUTO_RELOAD_COOLDOWN = 10_000;
const MOBILE_WALLET_QUERY = '(max-width: 618px)';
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
    const { isCreatedPrivyWallet } = useIsCreatedPrivyWallet();
    const pathname = usePathname();
    useResumePendingPrediction(pathname);
    const openFireflyWallet = useOpenFireflyWallet();
    const isAuthorized = useFireflyWalletStore((state) => state.isAuthorized);
    const isConnected = useFireflyWalletStore((state) => state.isConnected);
    const setWallet = useFireflyWalletStore((state) => state.setWallet);
    const { updateFireflyWalletIsOpen, subscribeToWalletEvents } = useGlobalState();
    const allConnectionsQuery = useAllConnections();
    const appKitAccounts = useAppKitAccounts();
    const isMobile = useMediaQuery(MOBILE_WALLET_QUERY);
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

    const isWalletDisabledPath =
        pathname.startsWith(PageRoute.Settings) ||
        pathname.startsWith(PageRoute.Messages) ||
        pathname.startsWith(PageRoute.Chat);
    // These paths collapse the closed drawer to a FAB instead of peeking a 56px header bar.
    const isFabOnlyPath = pathname.startsWith(PageRoute.Perpetuals) || pathname.startsWith('/event/');

    useUpdateEffect(() => {
        if (isWalletDisabledPath && isOpen) {
            updateFireflyWalletIsOpen(false);
        }
    }, [isWalletDisabledPath, isOpen, updateFireflyWalletIsOpen]);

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

    // FW-8151: the dock's open affordances are contextual entry points — on prediction/perps
    // surfaces the wallet opens straight into the matching Prediction Profile, market order
    // panel, or perps Buy/Long panel instead of whatever page it last rested on.
    const isOpeningWalletRef = useRef(false);
    const handleOpenWallet = useCallback(async () => {
        // Re-entrancy guard: a second click while a cold-start auth wait is pending would send a
        // second navigation (and its telemetry open event) for the same intent.
        if (isOpeningWalletRef.current) return;
        isOpeningWalletRef.current = true;

        try {
            let path: string | undefined;
            try {
                path = getContextualWalletPathForPathname(pathname) ?? getRegisteredContextualWalletPath();
            } catch {
                // The open itself must never be blocked by deep-link path computation.
                path = undefined;
            }

            updateFireflyWalletIsOpen(true);
            if (!path) return;
            // Cold start: the wallet iframe may not have finished its Privy handshake yet.
            if (!useFireflyWalletStore.getState().isAuthorized) await waitForAuthorization();
            // Abandonment guard: the user (or the wallet-disabled-path effect) may have closed the
            // wallet while we waited — don't force it back open with a stale navigation.
            if (!useGlobalState.getState().fireflyWalletIsOpen) return;
            openFireflyWallet({ path });
        } finally {
            isOpeningWalletRef.current = false;
        }
    }, [openFireflyWallet, pathname, updateFireflyWalletIsOpen]);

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
                className={cn(
                    'fixed bottom-0 left-1/2 h-0 w-full max-w-[1265px] -translate-x-1/2 duration-100',
                    isOpen ? 'z-50' : 'z-30',
                    {
                        'pointer-events-none translate-y-full opacity-0': isWalletDisabledPath && !isOpen,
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
                    />
                </div>
                <button
                    type="button"
                    aria-label="Open Firefly Wallet"
                    className={cn(
                        'absolute bottom-4 right-4 z-50 flex size-12 origin-bottom-right items-center justify-center rounded-2xl bg-lightBg text-main shadow-lg duration-150 lg:right-0',
                        isOpen ? 'pointer-events-none scale-[3] opacity-0' : 'cursor-pointer',
                        { 'lg:hidden': !isFabOnlyPath },
                    )}
                    onClick={() => void handleOpenWallet()}
                >
                    <WalletIcon width={24} height={20.6} />
                </button>
            </div>
        </>
    );
}
