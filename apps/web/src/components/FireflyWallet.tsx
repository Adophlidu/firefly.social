'use client';

import ArrowLineDownIcon from '@dimensiondev/assets/arrow-line-down.svg';
import MoreIcon from '@dimensiondev/assets/more-fill.svg';
import ReloadIcon from '@dimensiondev/assets/reload.svg';
import SecurityIcon from '@dimensiondev/assets/security-solid.svg';
import WalletIcon from '@dimensiondev/assets/wallet.svg';
import { NetworkType, PageRoute, STATUS, WalletSource } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { classNames, safeUnreachable } from '@dimensiondev/utils';
import { MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useUpdateEffect } from 'react-use';
import type { Address } from 'viem';

import { MoreActionMenu } from '@/components/MoreActionMenu.js';
import { FIREFLY_WALLET_IFRAME_ID } from '@/constants/fireflyWallet.js';
import { usePathname } from '@/esm/navigation.js';
import { reconnectPrivyWallet } from '@/helpers/reconnectPrivyWallet.js';
import { useAllConnections } from '@/hooks/useAllConnections.js';
import { useAppKitAccounts } from '@/hooks/useAppKitAccounts.js';
import { useIsCreatedPrivyWallet } from '@/hooks/useIsCreatedPrivyWallet.js';
import { useIsLoginFirefly } from '@/hooks/useIsLoginFirefly.js';
import { captureFireflyWalletEvent } from '@/providers/telemetry/captureFireflyWalletEvent.js';
import { EventId } from '@/providers/types/Telemetry.js';
import { useFireflyWalletStore } from '@/store/useFireflyWalletStore.js';
import { useGlobalState } from '@/store/useGlobalStore.js';

// Auto-reload the crashed wallet iframe at most once per this window, so an iframe that keeps
// crashing on load can't trigger an infinite reload loop.
const AUTO_RELOAD_COOLDOWN = 10_000;
// Reload the wallet iframe when returning after the tab was backgrounded long enough for the
// cross-app AppKit/Privy connection to wedge — a soft refresh can't unwedge it (see FW-7975).
const STANDBY_THRESHOLD = 180_000;

export function FireflyWallet() {
    const isLogin = useIsLoginFirefly();
    const isOpen = useGlobalState.use.fireflyWalletIsOpen();
    const { isCreatedPrivyWallet } = useIsCreatedPrivyWallet();
    const pathname = usePathname();
    const isAuthorized = useFireflyWalletStore((state) => state.isAuthorized);
    const setWallet = useFireflyWalletStore((state) => state.setWallet);
    const { updateFireflyWalletIsOpen, subscribeToWalletEvents } = useGlobalState();
    const allConnectionsQuery = useAllConnections();
    const appKitAccounts = useAppKitAccounts();

    // The wallet content lives in a cross-app iframe (apps/wallet) that can crash into its own
    // error boundary after the tab is idle. Collapse/expand only toggles opacity, so the crash
    // sticks. We reload the iframe to recover — but only when it actually crashed, tracked here.
    const hasWalletErrorRef = useRef(false);
    const lastReloadAtRef = useRef(0);
    // Timestamp the tab was last hidden; consumed by the standby-reload branch on visibilitychange.
    const hiddenAtRef = useRef(0);

    const handleRefresh = useCallback(() => {
        const iframe = document.getElementById(FIREFLY_WALLET_IFRAME_ID) as HTMLIFrameElement | null;
        if (iframe) {
            iframe.contentWindow?.location.reload();
        }
        hasWalletErrorRef.current = false;
        lastReloadAtRef.current = Date.now();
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

    useEffect(() => {
        if (!isAuthorized) return;

        setWallet(NetworkType.Ethereum, walletAccounts[NetworkType.Ethereum]);
        setWallet(NetworkType.Solana, walletAccounts[NetworkType.Solana]);
    }, [walletAccounts, isAuthorized, setWallet]);

    const isWalletDisabledPath = pathname.startsWith(PageRoute.Settings) || pathname.startsWith(PageRoute.Messages);
    const isLauncherHiddenPath = isWalletDisabledPath || pathname.startsWith(PageRoute.Perpetuals);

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
    useUpdateEffect(() => {
        if (isOpen) autoReloadCrashedIframe();
    }, [isOpen, autoReloadCrashedIframe]);

    if (!isLogin || !isCreatedPrivyWallet) return null;

    return (
        <>
            <div
                className={classNames(
                    'fixed bottom-0 left-1/2 h-0 w-full max-w-[1265px] -translate-x-1/2 duration-100',
                    isOpen ? 'z-50' : 'z-30',
                    {
                        'pointer-events-none translate-y-full opacity-0': isLauncherHiddenPath && !isOpen,
                    },
                )}
            >
                <div
                    className={classNames(
                        'absolute bottom-0 right-4 z-50 size-[calc(100%-32px)] h-[600px] max-w-[385px] origin-bottom-right overflow-hidden rounded-xl border border-line bg-primaryBottom bg-bottom pt-14 text-main shadow-lg duration-300 lg:right-0',
                        { 'translate-y-[calc(100%-56px)] max-lg:scale-0 max-lg:opacity-0': !isOpen },
                    )}
                >
                    <div
                        className="absolute left-0 top-0 flex h-14 w-full items-center justify-between whitespace-nowrap border-b border-b-line bg-lightBg px-5"
                        onClick={() => {
                            if (!isOpen) {
                                updateFireflyWalletIsOpen(true);
                            }
                        }}
                    >
                        <div className="flex items-center text-medium font-medium">
                            <WalletIcon width={24} height={24} className="mr-2" />
                            <Trans>Firefly Wallet</Trans>
                        </div>
                        <div className="flex items-center gap-2">
                            {isOpen ? (
                                <MoreActionMenu
                                    useTransition={false}
                                    loginRequired={false}
                                    className="relative"
                                    menuOnClick={(e) => e.stopPropagation()}
                                    menuButton={
                                        <MenuButton className="flex size-6 cursor-pointer items-center justify-center rounded-full border border-secondaryLine bg-bg text-main">
                                            <MoreIcon width={12} height={12} />
                                        </MenuButton>
                                    }
                                >
                                    <MenuItems
                                        portal
                                        anchor="bottom end"
                                        className="z-50 flex w-max min-w-[110px] flex-col overflow-hidden rounded-lg border border-line bg-primaryBottom py-3 text-base text-main shadow-lg"
                                    >
                                        <MenuItem>
                                            {({ close }) => (
                                                <button
                                                    className="flex cursor-pointer items-center gap-2 px-3 py-1 hover:bg-bg"
                                                    onClick={() => {
                                                        close();
                                                        handleRefresh();
                                                    }}
                                                >
                                                    <ReloadIcon width={18} height={18} className="-scale-x-100" />
                                                    <span className="text-base font-bold">
                                                        <Trans>Refresh</Trans>
                                                    </span>
                                                </button>
                                            )}
                                        </MenuItem>
                                        {envs.external.NEXT_PUBLIC_PIN_CODE === STATUS.Enabled ? (
                                            <MenuItem>
                                                {({ close }) => (
                                                    <button
                                                        className="flex cursor-pointer items-center gap-2 px-3 py-1 hover:bg-bg"
                                                        onClick={() => {
                                                            close();
                                                            iframeBridgeProvider.request(
                                                                IframeBridgeMethod.NAVIGATE,
                                                                { path: '/security' },
                                                                { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
                                                            );
                                                        }}
                                                    >
                                                        <SecurityIcon width={18} height={18} className="-scale-x-100" />
                                                        <span className="text-base font-bold">
                                                            <Trans>Security & Privacy</Trans>
                                                        </span>
                                                    </button>
                                                )}
                                            </MenuItem>
                                        ) : null}
                                    </MenuItems>
                                </MoreActionMenu>
                            ) : null}
                            <button
                                className="flex size-6 cursor-pointer items-center justify-center rounded-full border border-secondaryLine bg-bg"
                                onClick={() => updateFireflyWalletIsOpen(!isOpen)}
                            >
                                <ArrowLineDownIcon
                                    width={12}
                                    height={12}
                                    className={classNames({
                                        'rotate-180': !isOpen,
                                    })}
                                />
                            </button>
                        </div>
                    </div>
                    <iframe
                        id={FIREFLY_WALLET_IFRAME_ID}
                        src={'/wallet-iframe'}
                        className={classNames('size-full duration-100', {
                            'opacity-0': !isOpen,
                        })}
                    />
                </div>
                <button
                    className={classNames(
                        'absolute bottom-4 right-4 z-50 flex size-12 origin-bottom-right items-center justify-center rounded-2xl bg-lightBg text-main shadow-lg duration-150 lg:right-0 lg:hidden',
                        isOpen ? 'pointer-events-none scale-[3] opacity-0' : 'cursor-pointer',
                    )}
                    onClick={() => updateFireflyWalletIsOpen(true)}
                >
                    <WalletIcon />
                </button>
            </div>
        </>
    );
}
