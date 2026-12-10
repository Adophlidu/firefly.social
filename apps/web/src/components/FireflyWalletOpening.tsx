'use client';

import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { Loading } from '@dimensiondev/ui/Loading';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

/**
 * The open wallet drawer's frame with a spinner. It stands in for the Firefly Wallet while the
 * real drawer cannot render yet, so opening the wallet early on a page shows a drawer on its way
 * instead of nothing. Kept free of wallet imports: it renders before the wallet chunk loads.
 */
export const FireflyWalletOpening = memo(function FireflyWalletOpening() {
    const { t } = useLingui();
    return (
        <div
            // Same markers as the real drawer, so a page that makes room for the open wallet (the
            // perps terminal) already does while it loads instead of sitting underneath it.
            data-wallet-dock="open"
            className="fixed bottom-0 left-1/2 z-50 h-0 w-full max-w-[var(--app-frame-max-width,1265px)] -translate-x-1/2"
        >
            <div
                role="status"
                data-wallet-panel=""
                aria-label={t`Opening Firefly Wallet`}
                className="absolute bottom-[var(--wallet-dock-offset,0px)] right-4 z-50 h-[var(--wallet-dock-height,600px)] w-[calc(100%-32px)] max-w-[385px] overflow-hidden rounded-xl border border-line bg-lightBottom pt-14 text-main shadow-lg dark:bg-darkBottom max-md:fixed max-md:inset-x-0 max-md:h-[min(76dvh,680px)] max-md:w-full max-md:max-w-none max-md:rounded-b-none max-md:rounded-t-2xl max-md:border-x-0 max-md:border-b-0 max-md:pt-8 lg:right-[var(--wallet-dock-offset,0px)]"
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
