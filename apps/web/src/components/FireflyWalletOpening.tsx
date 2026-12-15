'use client';

import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { Loading } from '@dimensiondev/ui/Loading';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { usePathname } from '#/esm/navigation.js';
import {
    DOCK_ATTACH_MIN_WIDTH,
    DOCK_ATTACHED_WALLET_OFFSET,
    DOCK_EDGE_MARGIN,
    DOCK_PANEL_BOTTOM_OFFSET,
} from '#/helpers/resolveDockLayout.js';
import { isPredictionEventDetailPath, isWalletAttachDefaultPath } from '#/helpers/walletDockPaths.js';
import { useDockViewportWidth } from '#/hooks/useDockLayout.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useDockStore } from '#/store/useDockStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

/**
 * The open wallet drawer's frame with a spinner. It stands in for the Firefly Wallet while the
 * real drawer cannot render yet, so opening the wallet early on a page shows a drawer on its way
 * instead of nothing. Kept free of wallet imports: it renders before the wallet chunk loads.
 */
export const FireflyWalletOpening = memo(function FireflyWalletOpening() {
    const { t } = useLingui();
    const pathname = usePathname();
    const viewportWidth = useDockViewportWidth();
    const walletAttachOverride = useDockStore.use.walletAttachOverride();
    const effectiveMode = walletAttachOverride ?? (isWalletAttachDefaultPath(pathname) ? 'attached' : 'floating');
    const isAttached = viewportWidth >= DOCK_ATTACH_MIN_WIDTH && effectiveMode === 'attached';
    const replacesAside = isAttached && isPredictionEventDetailPath(pathname);

    return (
        <div
            data-wallet-dock="open"
            data-wallet-attached={isAttached ? '' : undefined}
            data-wallet-replaces-aside={replacesAside ? '' : undefined}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-50 h-0"
        >
            <div
                role="status"
                data-wallet-panel=""
                aria-label={t`Opening Firefly Wallet`}
                style={
                    isAttached
                        ? {
                              right: `var(--wallet-dock-offset, ${DOCK_ATTACHED_WALLET_OFFSET}px)`,
                              bottom: `var(--wallet-dock-offset, ${DOCK_ATTACHED_WALLET_OFFSET}px)`,
                              height: `var(--wallet-dock-height, calc(100dvh - ${DOCK_ATTACHED_WALLET_OFFSET * 2}px))`,
                          }
                        : {
                              right: DOCK_EDGE_MARGIN,
                              bottom: `calc(var(--mobile-bottom-bar-height, 0px) + ${DOCK_PANEL_BOTTOM_OFFSET}px)`,
                              height: `min(600px, calc(100dvh - var(--mobile-bottom-bar-height, 0px) - ${DOCK_PANEL_BOTTOM_OFFSET + DOCK_EDGE_MARGIN}px))`,
                          }
                }
                className="pointer-events-auto absolute z-50 w-[385px] overflow-hidden rounded-xl border border-line bg-lightBottom pt-14 text-main shadow-lg dark:bg-darkBottom max-md:fixed max-md:inset-x-0 max-md:!bottom-0 max-md:!right-0 max-md:!h-[min(76dvh,680px)] max-md:w-full max-md:max-w-none max-md:rounded-b-none max-md:rounded-t-2xl max-md:border-x-0 max-md:border-b-0 max-md:pt-8"
            >
                {/* Desktop title bar; mobile sheet is handle-only (matches FireflyWallet). */}
                <div className="absolute left-0 top-0 hidden h-14 w-full items-center whitespace-nowrap border-b border-b-line px-5 text-medium font-medium md:flex">
                    <WalletIcon width={21} height={18} className="mr-2" />
                    <Trans>Firefly Wallets</Trans>
                </div>
                <span
                    aria-hidden
                    className="absolute left-1/2 top-3.5 h-1 w-10 -translate-x-1/2 rounded-full bg-secondaryLine md:hidden"
                />
                <Loading minHeight="100%" className="h-full" />
            </div>
        </div>
    );
});

/**
 * {@link FireflyWalletOpening} for the stages before the wallet component exists (the wallet
 * stack still booting, its chunk still loading): shown only when a signed-in user has asked for
 * the wallet to open, e.g. through a `?trade=` link or a click right after the page loaded.
 */
export const FireflyWalletOpeningWhenRequested = memo(function FireflyWalletOpeningWhenRequested() {
    const isLogin = useIsLoginFirefly();
    const isOpen = useGlobalState.use.fireflyWalletIsOpen();
    if (!isLogin || !isOpen) return null;
    return <FireflyWalletOpening />;
});
